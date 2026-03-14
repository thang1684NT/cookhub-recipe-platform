using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class RecipeRepository : IRecipeRepository
    {
        private readonly CookingCommunityContext _context;
        public RecipeRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        private IQueryable<Recipe> ApplyRecipeFilters(
            IQueryable<Recipe> source,
            int? userId = null,
            string? search = null,
            int? countryId = null,
            string? difficulty = null,
            int? categoryId = null,
            int? tagId = null,
            string? status = null)
        {
            var normalizedStatus = status?.ToUpper();
            var normalizedDifficulty = difficulty?.ToUpper();

            if (normalizedStatus == null)
            {
                source = source.Where(r => r.Status == "APPROVED");
            }
            else
            {
                source = source.Where(r => r.Status == normalizedStatus);
            }

            // Lọc các công thức bị ẩn (chỉ áp dụng cho trang công khai, không áp dụng khi xem công thức của chính mình)
            if (!userId.HasValue)
            {
                source = source.Where(r => r.Status != "HIDDEN");
            }

            if (userId.HasValue)
                source = source.Where(r => r.AuthorId == userId.Value);

            if (!string.IsNullOrEmpty(search))
            {
                var keyword = search.ToLower();
                var isTagSearch = keyword.StartsWith("#");
                var normalizedKeyword = isTagSearch ? keyword.TrimStart('#') : keyword;

                if (string.IsNullOrWhiteSpace(normalizedKeyword))
                {
                    normalizedKeyword = keyword;
                }

                if (isTagSearch)
                {
                    source = source.Where(r => r.Tags.Any(t =>
                        EF.Functions.Like(
                            EF.Functions.Collate(t.Name.ToLower(), "Vietnamese_CI_AI"),
                            $"%{normalizedKeyword}%")));
                }
                else
                {
                    source = source.Where(r =>
                        EF.Functions.Like(
                            EF.Functions.Collate(r.Title.ToLower(), "Vietnamese_CI_AI"),
                            $"%{normalizedKeyword}%"
                        )
                        ||
                        EF.Functions.Like(
                            EF.Functions.Collate((r.Description ?? "").ToLower(), "Vietnamese_CI_AI"),
                            $"%{normalizedKeyword}%"
                        )
                        ||
                        r.RecipeIngredients.Any(i =>
                            EF.Functions.Like(
                                EF.Functions.Collate(i.IngredientName.ToLower(), "Vietnamese_CI_AI"),
                                $"%{normalizedKeyword}%"))
                        ||
                        (r.Country != null && EF.Functions.Like(
                            EF.Functions.Collate(r.Country.Name.ToLower(), "Vietnamese_CI_AI"),
                            $"%{normalizedKeyword}%"))
                        ||
                        r.Categories.Any(c =>
                            EF.Functions.Like(
                                EF.Functions.Collate(c.Name.ToLower(), "Vietnamese_CI_AI"),
                                $"%{normalizedKeyword}%"))
                        ||
                        r.Tags.Any(t =>
                            EF.Functions.Like(
                                EF.Functions.Collate(t.Name.ToLower(), "Vietnamese_CI_AI"),
                                $"%{normalizedKeyword}%"))
                        ||
                        (r.Author != null && (
                            EF.Functions.Like(
                                EF.Functions.Collate((r.Author.Username ?? "").ToLower(), "Vietnamese_CI_AI"),
                                $"%{normalizedKeyword}%")
                            ||
                            EF.Functions.Like(
                                EF.Functions.Collate((r.Author.FullName ?? "").ToLower(), "Vietnamese_CI_AI"),
                                $"%{normalizedKeyword}%")))
                    );
                }
            }

            if (countryId.HasValue)
                source = source.Where(r => r.CountryId == countryId.Value);

            if (!string.IsNullOrEmpty(normalizedDifficulty))
                source = source.Where(r => r.Difficulty == normalizedDifficulty);

            if (categoryId.HasValue)
                source = source.Where(r => r.Categories.Any(c => c.Id == categoryId.Value));

            if (tagId.HasValue)
                source = source.Where(r => r.Tags.Any(t => t.Id == tagId.Value));

            return source;
        }

        public async Task<IEnumerable<Recipe>> GetRecipesAsync(int? userId = null, string? search = null,
            int? countryId = null, string? difficulty = null, int? categoryId = null,
            int? tagId = null, string? status = null, string? sortBy = null,
            int page = 1, int pageSize = 10)
        {
            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.Favorites)
                .Include(r => r.Comments)
                .Include(r => r.Ratings)
                .AsNoTracking()
                .AsQueryable();

            query = ApplyRecipeFilters(query, userId, search, countryId, difficulty, categoryId, tagId, status);

            query = sortBy?.ToUpper() switch
            {
                "RECENT" => query.OrderByDescending(r => r.CreatedAt),
                "POPULAR" => query.OrderByDescending(r => r.Favorites.Count),
                "RATING" => query.OrderByDescending(r => r.Ratings.Average(rt => (double?)rt.Score) ?? 0),
                "OLDEST" => query.OrderBy(r => r.CreatedAt),
                _ => query.OrderByDescending(r => r.CreatedAt)
            };

            return await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<Recipe?> GetRecipeByIdAsync(int id)
        {
            return await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.Favorites)
                .Include(r => r.Comments)
                .Include(r => r.Ratings)
                .Include(r => r.RecipeImages)
                .Include(r => r.RecipeIngredients)
                .Include(r => r.RecipeSteps)
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == id);
        }

        public async Task<int> GetRecipesCountAsync(int? userId = null, string? search = null,
            int? countryId = null, string? difficulty = null, int? categoryId = null,
            int? tagId = null, string? status = null)
        {
            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.RecipeIngredients)
                .AsNoTracking()
                .AsQueryable();
            query = ApplyRecipeFilters(query, userId, search, countryId, difficulty, categoryId, tagId, status);
            return await query.CountAsync();
        }

        public async Task<IEnumerable<Recipe>> GetTopRecipesAsync(string? sortBy = null, int limit = 10)
        {
            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.Favorites)
                .Include(r => r.Comments)
                .Include(r => r.Ratings)
                .Where(r => r.Status == "APPROVED")
                .Where(r => r.Status != "HIDDEN") // Lọc các công thức bị ẩn
                .AsNoTracking()
                .AsQueryable();

            query = sortBy?.ToUpper() switch
            {
                "RATING" => query.OrderByDescending(r => r.Ratings.Average(rt => (double?)rt.Score) ?? 0),
                "LIKES" => query.OrderByDescending(r => r.Favorites.Count),
                "COMMENTS" => query.OrderByDescending(r => r.Comments.Count),
                "RECENT" => query.OrderByDescending(r => r.CreatedAt),
                _ => query.OrderByDescending(r => r.Ratings.Average(rt => (double?)rt.Score) ?? 0)
            };

            return await query.Take(limit).ToListAsync();
        }
        public async Task<PagedResponse<Approval>> GetApprovalHistoryAsync(int page, int pageSize, string? search = null, DateTime? fromDate = null, DateTime? toDate = null, string? action = null)
        {
            var query = _context.Approvals
                .Include(a => a.Recipe).ThenInclude(r => r.RecipeImages)
                .Include(a => a.Moderator)
                .Where(a => a.Action == "APPROVED" || a.Action == "REJECTED")
                .AsNoTracking();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var pattern = $"%{search.Trim()}%";
                query = query.Where(a =>
                    EF.Functions.Like(a.Recipe.Title, pattern) ||
                    EF.Functions.Like(a.Moderator.Username, pattern) ||
                    (a.Reason != null && EF.Functions.Like(a.Reason, pattern))
                );
            }

            if (fromDate.HasValue)
                query = query.Where(a => a.CreatedAt >= fromDate.Value);

            if (toDate.HasValue)
            {
                var endOfDay = toDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(a => a.CreatedAt <= endOfDay);
            }

            if (!string.IsNullOrEmpty(action))
                query = query.Where(a => a.Action == action.ToUpper());

            query = query.OrderByDescending(a => a.CreatedAt);

            var total = await query.CountAsync();
            var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

            return new PagedResponse<Approval>
            {
                Data = items,
                Total = total,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task<PagedResponse<Recipe>> GetRecipesFromAdminAsync(
      string? search,
      string? status,
      DateTime? fromDate,
      DateTime? toDate,
      int page,
      int pageSize)
        {
            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Favorites)
                .Include(r => r.Comments)
                .Include(r => r.RecipeImages)
                .AsNoTracking();

            if (!string.IsNullOrWhiteSpace(status))
            {
                var s = status.Trim().ToUpper();
                if (s == "ALL")
                {
                }
                else if (s == "REPORTED")
                {
                    var reportedIds = _context.Reports
                        .Where(r => r.TargetType == "RECIPE" &&
                                   _context.Recipes.Any(rec => rec.Id == r.TargetId && rec.Status == "APPROVED"))
                        .Select(r => r.TargetId)
                        .Distinct();
                    query = query.Where(r => r.Status == "APPROVED" && reportedIds.Contains(r.Id));
                }
                else
                {
                    query = query.Where(r => r.Status == s);
                }
            }
            else
            {
                query = query.Where(r => r.Status == "PENDING");
            }

            if (fromDate.HasValue)
                query = query.Where(r => r.CreatedAt >= fromDate.Value.Date);

            if (toDate.HasValue)
                query = query.Where(r => r.CreatedAt <= toDate.Value.Date.AddDays(1).AddTicks(-1));

            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(r => r.Title.Contains(search) || r.Author.Username.Contains(search));

            query = query.OrderByDescending(r => r.CreatedAt);

            var total = await query.CountAsync();
            var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

            return new PagedResponse<Recipe>
            {
                Data = items,
                Total = total,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task<Recipe?> GetRecipeDetailEntityAsync(int id)
        {
            return await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)

                .Include(r => r.Categories)
                .Include(r => r.Tags)

                .Include(r => r.RecipeIngredients)
                .Include(r => r.RecipeSteps)
                    .ThenInclude(s => s.RecipeStepImages)
                .Include(r => r.RecipeImages)
                .Include(r => r.RecipeVideos)
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == id);
        }

        public async Task<PagedResponse<Report>> GetProcessedReportsAsync(
     int page, int pageSize,
     string? search,
     DateTime? fromDate,
     DateTime? toDate,
     string? action)
        {
            var query = _context.Reports
                .Include(r => r.Reporter)
                .Include(r => r.HandledByNavigation)
                .Where(r => r.TargetType == "RECIPE" &&
                           (r.Status == "RESOLVED" || r.Status == "REJECTED"))
                .AsNoTracking();

            if (!string.IsNullOrEmpty(action))
            {
                var act = action.ToUpper();
                if (act == "RESOLVED" || act == "REJECTED")
                    query = query.Where(r => r.Status == act);
            }

            if (fromDate.HasValue)
                query = query.Where(r => r.HandledAt >= fromDate.Value);

            if (toDate.HasValue)
                query = query.Where(r => r.HandledAt <= toDate.Value.Date.AddDays(1).AddTicks(-1));

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = $"%{search.Trim()}%";
                query = query.Where(r =>
                    _context.Recipes.Any(recipe => recipe.Id == r.TargetId && EF.Functions.Like(recipe.Title, s)) ||
                    EF.Functions.Like(r.Reporter.Username, s) ||
                    (r.HandledByNavigation != null && EF.Functions.Like(r.HandledByNavigation.Username, s)) ||
                    (r.HandledReason != null && EF.Functions.Like(r.HandledReason, s))
                );
            }

            query = query.OrderByDescending(r => r.HandledAt);
            var total = await query.CountAsync();
            var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

            return new PagedResponse<Report>
            {
                Data = items,
                Total = total,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task<List<Approval>> GetRecipeHistoryAsync(int recipeId)
        {
            return await _context.Approvals
                .Include(a => a.Moderator)
                .Include(a => a.Recipe)
                .Where(a => a.RecipeId == recipeId)
                .OrderByDescending(a => a.CreatedAt)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<PagedResponse<Recipe>> GetAdminRecipesAsync(string? search, string? status, int page, int pageSize)
        {
            var reportedApprovedIds = _context.Reports
                .Where(r => r.TargetType == "RECIPE")
                .Where(r => _context.Recipes.Any(recipe => recipe.Id == r.TargetId && recipe.Status == "APPROVED"))
                .Select(r => r.TargetId)
                .Distinct();

            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Favorites)
                .Include(r => r.Comments)
                .Include(r => r.RecipeImages)
                .Where(r => r.Status == "PENDING" ||
                            (r.Status == "APPROVED" && reportedApprovedIds.Contains(r.Id)))
                .AsNoTracking()
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(r => r.Title.Contains(search) || r.Author.Username.Contains(search));

            if (!string.IsNullOrWhiteSpace(status))
            {
                status = status.ToUpper();
                if (status == "PENDING")
                    query = query.Where(r => r.Status == "PENDING");
                else if (status == "REPORTED")
                    query = query.Where(r => r.Status == "APPROVED" && reportedApprovedIds.Contains(r.Id));
            }

            var total = await query.CountAsync();
            var items = await query.OrderByDescending(r => r.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

            return new PagedResponse<Recipe>
            {
                Data = items,
                Total = total,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task<List<Report>> GetRecipeReportsAsync(int recipeId)
        {
            return await _context.Reports
                .Include(r => r.Reporter)
                .Where(r => r.TargetType == "RECIPE" && r.TargetId == recipeId)
                .OrderByDescending(r => r.CreatedAt)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<bool> HideRecipeAsync(int id, int moderatorId, string reason)
        {
            var recipe = await _context.Recipes.FindAsync(id);
            if (recipe == null || recipe.Status != "APPROVED") return false;

            recipe.Status = "HIDDEN";
            var approval = new Approval
            {
                RecipeId = id,
                ModeratorId = moderatorId,
                Action = "HIDDEN",
                Reason = reason,
                CreatedAt = DateTime.Now
            };
            _context.Approvals.Add(approval);

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<RecipeDetailResponse?> GetRecipeDetailAsync(int id)
        {
            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.RecipeIngredients)
                .Include(r => r.RecipeSteps)
                    .ThenInclude(s => s.RecipeStepImages)
                .Include(r => r.RecipeImages)
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == id);

            if (recipe == null) return null;

            return new RecipeDetailResponse
            {
                Id = recipe.Id,
                Title = recipe.Title,
                Description = recipe.Description ?? string.Empty,
                ThumbnailUrl = recipe.ThumbnailUrl ?? recipe.RecipeImages?.FirstOrDefault()?.ImageUrl ?? string.Empty,
                AuthorUsername = recipe.Author.Username,
                Difficulty = recipe.Difficulty ?? "EASY",
                CookingTime = recipe.CookingTime ?? 0,
                ServingSize = recipe.ServingSize ?? 1,
                Ingredients = recipe.RecipeIngredients.Select(ri => new IngredientResponseDto
                {
                    Id = ri.Id,
                    Name = ri.IngredientName ?? "Không rõ",
                    Quantity = ri.Quantity?.ToString(),
                    Unit = ri.Unit,
                    DisplayOrder = ri.DisplayOrder
                }).ToList(),

                Steps = recipe.RecipeSteps
                    .OrderBy(s => s.StepNumber)
                    .Select(s => new StepResponseDto
                    {
                        Id = s.Id,
                        StepNumber = s.StepNumber,
                        Title = s.Title,
                        Description = s.Description,
                        EstimatedTime = s.EstimatedTime,
                        Images = s.RecipeStepImages.Select(img => new StepImageResponseDto
                        {
                            Id = img.Id,
                            ImageUrl = img.ImageUrl ?? "",
                            Caption = img.Caption,
                            DisplayOrder = img.DisplayOrder
                        }).ToList()
                    }).ToList()
            };
        }

        public async Task<bool> UpdateStatusAsync(int id, string status, int moderatorId, string? reason = null)
        {
            var recipe = await _context.Recipes.FindAsync(id);
            if (recipe == null) return false;

            recipe.Status = status;

            if (status == "APPROVED") recipe.ApprovedAt = DateTime.Now;

            else if (status == "REJECTED") recipe.UpdatedAt = DateTime.Now;

            var approval = new Approval
            {
                RecipeId = id,
                ModeratorId = moderatorId,
                Action = status == "APPROVED" ? "APPROVED" : "REJECTED",
                Reason = reason,
                CreatedAt = DateTime.Now
            };
            _context.Approvals.Add(approval);

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var recipe = await _context.Recipes.FindAsync(id);
            if (recipe == null) return false;

            _context.Recipes.Remove(recipe);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<RecipeListResponseDto> GetRecipesForModerationAsync(string? search, string? status, int? categoryId, string? sortBy, int page, int pageSize, int? moderatorId = null)
        {
            var reportedApprovedIds = _context.Reports
                .Where(r => r.TargetType == "RECIPE")
                .Where(r => _context.Recipes.Any(recipe => recipe.Id == r.TargetId && recipe.Status == "APPROVED"))
                .Select(r => r.TargetId)
                .Distinct();

            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Categories)
                .Include(r => r.Favorites)
                .Include(r => r.Ratings)
                .Include(r => r.Comments)
                .Include(r => r.RecipeImages)
                .Include(r => r.Approvals) 
                .AsQueryable();

            var normalizedStatus = !string.IsNullOrWhiteSpace(status) ? status.ToUpper() : null;
            var normalizedSort = !string.IsNullOrWhiteSpace(sortBy) ? sortBy.ToUpper() : null;

            if (moderatorId.HasValue && (normalizedStatus == "APPROVED" || normalizedStatus == "REJECTED" || normalizedStatus == "HIDDEN"))
            {
                query = query.Where(r => r.Approvals.Any(a => a.ModeratorId == moderatorId.Value && a.Action == normalizedStatus));
            }
            else
            {
                if (normalizedStatus != null)
                {
                    if (normalizedStatus == "REPORTED")
                    {
                        query = query.Where(r => reportedApprovedIds.Contains(r.Id));
                    }
                    else
                    {
                        query = query.Where(r => r.Status == normalizedStatus);
                    }
                }
            }


            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(r => r.Title.Contains(search) || r.Author.Username.Contains(search));

            if (categoryId.HasValue)
                query = query.Where(r => r.Categories.Any(c => c.Id == categoryId.Value));

            var total = await query.CountAsync();

            query = normalizedSort switch
            {
                "RECENT" or "NEWEST" => query.OrderByDescending(r => r.CreatedAt),
                "OLDEST" => query.OrderBy(r => r.CreatedAt),
                "POPULAR" or "LIKES" => query.OrderByDescending(r => r.Favorites.Count),
                "RATING" => query.OrderByDescending(r => r.Ratings.Average(rt => (double?)rt.Score) ?? 0),
                _ => query.OrderByDescending(r => r.CreatedAt)
            };

            var recipes = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var recipeIds = recipes.Select(r => r.Id).ToList();
            var reportCounts = await _context.Reports
                .Where(r => r.TargetType == "RECIPE" && recipeIds.Contains(r.TargetId))
                .GroupBy(r => r.TargetId)
                .Select(g => new { RecipeId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.RecipeId, x => x.Count);

            var items = recipes.Select(r => new RecipeSummaryDto
            {
                Id = r.Id,
                Title = r.Title,
                Description = r.Description,
                ThumbnailUrl = GetThumbnailUrl(r),
                AuthorId = r.AuthorId,
                AuthorName = r.Author?.Username ?? "",
                CookingTime = r.CookingTime,
                ServingSize = r.ServingSize,
                Difficulty = r.Difficulty,
                Status = r.Status ?? "DRAFT",
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt,
                FavoriteCount = r.Favorites?.Count ?? 0,
                RatingCount = r.Ratings?.Count ?? 0,
                AverageRating = r.Ratings != null && r.Ratings.Any() ? r.Ratings.Average(rt => (double?)rt.Score) : null,
                CommentCount = r.Comments?.Count ?? 0,
                ReportCount = reportCounts.GetValueOrDefault(r.Id, 0),
                Categories = r.Categories?.Select(c => new DTO.Response.CategoryDto { Id = c.Id, Name = c.Name }).ToList() ?? new List<DTO.Response.CategoryDto>(),
                CategoryId = r.Categories?.FirstOrDefault()?.Id
            }).ToList();

            return new RecipeListResponseDto
            {
                Recipes = items,
                TotalCount = total,
                PageNumber = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling(total / (double)pageSize)
            };
        }

        private string? GetThumbnailUrl(Recipe? recipe)
        {
            const string PLACEHOLDER_URL = "https://via.placeholder.com/400x300.png?text=No+Image";
            if (recipe == null) return PLACEHOLDER_URL;

            if (!string.IsNullOrEmpty(recipe.ThumbnailUrl))
                return recipe.ThumbnailUrl;

            var cover = recipe.RecipeImages?.FirstOrDefault(img => img.IsCover == true);
            if (cover != null)
                return cover.ImageUrl;
            
            var firstImage = recipe.RecipeImages?
                .OrderBy(img => img.DisplayOrder ?? int.MaxValue)
                .FirstOrDefault()?.ImageUrl;

            return !string.IsNullOrEmpty(firstImage) ? firstImage : PLACEHOLDER_URL;
        }

        public async Task<Recipe?> GetByIdAsync(int id)
        {
            return await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Approvals)
                .FirstOrDefaultAsync(r => r.Id == id);
        }


public async Task HardDeleteRecipe(int id)
        {
            var recipe = await _context.Recipes.FindAsync(id);
          
                _context.Recipes.Remove(recipe);
                await _context.SaveChangesAsync();
            
        }



        public void Add<TEntity>(TEntity entity) where TEntity : class
        {
            _context.Set<TEntity>().Add(entity);
        }

        public void AddRange<TEntity>(IEnumerable<TEntity> entities) where TEntity : class
        {
            _context.Set<TEntity>().AddRange(entities);
        }

        public void Remove<TEntity>(TEntity entity) where TEntity : class
        {
            _context.Set<TEntity>().Remove(entity);
        }

        public void RemoveRange<TEntity>(IEnumerable<TEntity> entities) where TEntity : class
        {
            _context.Set<TEntity>().RemoveRange(entities);
        }

        public Task SaveChangesAsync()
        {
            return _context.SaveChangesAsync();
        }

    
    }
}
