using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;
using System.Linq;

namespace CookingCommunity.Services
{
    public class RecipeService : IRecipeService
    {
        private readonly CookingCommunityContext _context;
        private readonly ILogger<RecipeService> _logger;
        private readonly IRecipeRepository _recipeRepository;
        private readonly IRecipeFileService _fileService;
        private readonly IRecipeMappingService _mappingService;
        private readonly IRecipeValidationService _validationService;
        public readonly INotificationService _notificationService;
        private readonly INotificationEventService _notificationEventService;
        private readonly IVectorSearchService _vectorSearchService;

        public RecipeService(
            CookingCommunityContext context,
            ILogger<RecipeService> logger,
            IRecipeRepository recipeRepository,
            IRecipeFileService fileService,
            IRecipeMappingService mappingService,
            IRecipeValidationService validationService,
            INotificationEventService notificationEventService,
            INotificationService notificationService,
            IVectorSearchService vectorSearchService)
        {
            _context = context;
            _logger = logger;
            _recipeRepository = recipeRepository;
            _fileService = fileService;
            _mappingService = mappingService;
            _validationService = validationService;
            _notificationService = notificationService;
            _notificationEventService = notificationEventService;
            _vectorSearchService = vectorSearchService;
        }

        public async Task<RecipeResponseDto> CreateRecipeAsync(CreateRecipeRequestDto request, int userId)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            await _validationService.ValidateCountryAsync(request.CountryId);

            var recipe = new Recipe
            {
                Title = request.Title,
                Description = request.Description,
                AuthorId = userId,
                CountryId = request.CountryId,
                CookingTime = request.CookingTime,
                ServingSize = request.ServingSize,
                Difficulty = request.Difficulty?.ToUpper(),
                Status = "DRAFT",
                CreatedAt = DateTime.Now
            };

            _recipeRepository.Add(recipe);
            await _recipeRepository.SaveChangesAsync();
            _logger.LogInformation("Recipe created with ID: {RecipeId}", recipe.Id);

            if (request.Thumbnail != null && request.Thumbnail.Length > 0)
            {
                try
                {
                    _logger.LogInformation("Uploading thumbnail for recipe {RecipeId}", recipe.Id);
                    recipe.ThumbnailUrl = await _fileService.UploadThumbnailAsync(request.Thumbnail, recipe.Id);
                    await _recipeRepository.SaveChangesAsync();
                    _logger.LogInformation("Thumbnail uploaded successfully: {ThumbnailUrl}", recipe.ThumbnailUrl);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to upload thumbnail for recipe {RecipeId}", recipe.Id);
                }
            }

            if (request.CategoryIds != null && request.CategoryIds.Any())
            {
                var categories = await _context.Categories
                    .Where(c => request.CategoryIds.Contains(c.Id))
                    .ToListAsync();

                foreach (var category in categories)
                {
                    recipe.Categories.Add(category);
                }
            }

            if (request.Ingredients != null && request.Ingredients.Any())
            {
                var ingredients = request.Ingredients.Select((ing, index) => new RecipeIngredient
                {
                    RecipeId = recipe.Id,
                    IngredientName = ing.Name,
                    Quantity = ing.Quantity,
                    Unit = ing.Unit,
                    DisplayOrder = index
                });
                _recipeRepository.AddRange(ingredients);
            }

            await AddOrUpdateStepsAsync(recipe.Id, request.Steps);
            await AddRecipeImagesAsync(recipe.Id, request.Images);
            await AddRecipeVideosAsync(recipe.Id, request.Videos);
            await _recipeRepository.SaveChangesAsync();

             _vectorSearchService.SyncRecipeAsync(recipe.Id);

            return await _mappingService.MapToResponseDtoAsync(recipe);
        }

        public async Task<RecipeResponseDto> UpdateRecipeAsync(int recipeId, UpdateRecipeRequestDto request, int userId)
        {
            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.RecipeIngredients)
                .Include(r => r.RecipeSteps)
                    .ThenInclude(s => s.RecipeStepImages)
                .Include(r => r.RecipeImages)
                .Include(r => r.RecipeVideos)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            _validationService.ValidateOwnership(recipe, userId);

            if (recipe.Status != "DRAFT" && recipe.Status != "APPROVED" && recipe.Status != "REJECTED")
            {
                throw new AppException(ErrorCode.BAD_REQUEST, "Only DRAFT, APPROVED, or REJECTED recipes can be updated");
            }

            // If recipe was REJECTED, change it to DRAFT when edited
            if (recipe.Status == "REJECTED")
            {
                recipe.Status = "DRAFT";
                recipe.ApprovedAt = null;
            }

            if (!string.IsNullOrEmpty(request.Title))
                recipe.Title = request.Title;
            if (request.Description != null)
                recipe.Description = request.Description;

            await _validationService.ValidateCountryAsync(request.CountryId);
            recipe.CountryId = request.CountryId;

            if (request.CookingTime.HasValue)
                recipe.CookingTime = request.CookingTime;
            if (request.ServingSize.HasValue)
                recipe.ServingSize = request.ServingSize;
            if (!string.IsNullOrEmpty(request.Difficulty))
                recipe.Difficulty = request.Difficulty.ToUpper();

            recipe.UpdatedAt = DateTime.Now;

            if (request.CategoryIds != null)
            {
                recipe.Categories.Clear();
                var categories = await _context.Categories
                    .Where(c => request.CategoryIds.Contains(c.Id))
                    .ToListAsync();
                foreach (var category in categories)
                {
                    recipe.Categories.Add(category);
                }
            }

            if (request.TagNames != null)
            {
                var distinctTagNames = request.TagNames.Distinct().ToList();
                recipe.Tags.Clear();

                if (distinctTagNames.Count > 0)
                {
                    var existingTags = await _context.Tags
                        .Where(t => distinctTagNames.Contains(t.Name))
                        .ToListAsync();

                    var existingNames = existingTags.Select(t => t.Name).ToHashSet();
                    foreach (var tagName in distinctTagNames)
                    {
                        if (!existingNames.Contains(tagName))
                        {
                            var newTag = new Tag { Name = tagName };
                            existingTags.Add(newTag);
                            _recipeRepository.Add(newTag);
                        }
                    }

                    foreach (var tag in existingTags)
                    {
                        recipe.Tags.Add(tag);
                    }
                }
            }

            if (request.Ingredients != null && request.Ingredients.Any())
            {
                _recipeRepository.RemoveRange(recipe.RecipeIngredients);
                var ingredients = request.Ingredients.Select((ing, index) => new RecipeIngredient
                {
                    RecipeId = recipe.Id,
                    IngredientName = ing.Name,
                    Quantity = ing.Quantity,
                    Unit = ing.Unit,
                    DisplayOrder = index
                });
                _recipeRepository.AddRange(ingredients);
            }

            if (request.Steps != null && request.Steps.Any())
            {
                foreach (var step in recipe.RecipeSteps)
                {
                    _recipeRepository.RemoveRange(step.RecipeStepImages);
                }
                _recipeRepository.RemoveRange(recipe.RecipeSteps);
                await _recipeRepository.SaveChangesAsync();

                await AddOrUpdateStepsAsync(recipe.Id, request.Steps);
            }

            if (request.ImageIdsToDelete != null && request.ImageIdsToDelete.Any())
            {
                var imagesToDelete = await _context.RecipeImages
                    .Where(img => request.ImageIdsToDelete.Contains(img.Id) && img.RecipeId == recipeId)
                    .ToListAsync();

                foreach (var image in imagesToDelete)
                {
                    _fileService.DeleteFile(image.ImageUrl);
                }
                _recipeRepository.RemoveRange(imagesToDelete);
            }

            if (request.NewImages != null && request.NewImages.Any())
            {
                var currentImageCount = recipe.RecipeImages.Count;
                await AddRecipeImagesAsync(recipe.Id, request.NewImages, currentImageCount);
            }

            if (request.VideoIdsToDelete != null && request.VideoIdsToDelete.Any())
            {
                var videosToDelete = await _context.RecipeVideos
                    .Where(v => request.VideoIdsToDelete.Contains(v.Id) && v.RecipeId == recipeId)
                    .ToListAsync();

                foreach (var video in videosToDelete)
                {
                    _fileService.DeleteFile(video.VideoUrl);
                }
                _recipeRepository.RemoveRange(videosToDelete);
            }

            if (request.NewVideos != null && request.NewVideos.Any())
            {
                await AddRecipeVideosAsync(recipe.Id, request.NewVideos);
            }

            if (request.NewThumbnail != null)
            {
                if (!string.IsNullOrEmpty(recipe.ThumbnailUrl))
                {
                    _fileService.DeleteFile(recipe.ThumbnailUrl);
                }
                recipe.ThumbnailUrl = await _fileService.UploadThumbnailAsync(request.NewThumbnail, recipe.Id);
            }

            if (recipe.Status == "APPROVED")
            {
                var user = await _context.Users.FindAsync(userId);
                if (user != null && user.Level == "TRUSTED")
                {
                    recipe.Status = "APPROVED";
                    recipe.ApprovedAt = DateTime.Now;

                    var approval = new Approval
                    {
                        RecipeId = recipe.Id,
                        ModeratorId = userId,
                        Action = "APPROVED",
                        Reason = "Auto-approved for Trusted User (Edit)",
                        CreatedAt = DateTime.Now
                    };
                    _recipeRepository.Add(approval);
                    _logger.LogInformation("Recipe {RecipeId} edit auto-approved for Trusted User {UserId}", recipe.Id, userId);
                }
                else
                {
                    recipe.Status = "PENDING";
                    recipe.ApprovedAt = null;
                }
            }

            await _recipeRepository.SaveChangesAsync();

            _vectorSearchService.SyncRecipeAsync(recipe.Id);

            return await _mappingService.MapToResponseDtoAsync(recipe);
        }

        public async Task<bool> DeleteRecipeAsync(int recipeId, int userId)
        {
            var recipe = await _context.Recipes
                .Include(r => r.RecipeImages)
                .Include(r => r.RecipeVideos)
                .Include(r => r.RecipeSteps)
                    .ThenInclude(s => s.RecipeStepImages)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            _validationService.ValidateOwnership(recipe, userId);
            _validationService.ValidateStatus(recipe, "DRAFT", "HIDDEN", "deleted");

            _fileService.DeleteRecipeFiles(recipe);

            _recipeRepository.Remove(recipe);
            await _recipeRepository.SaveChangesAsync();

            return true;
        }

        public async Task<RecipeResponseDto> GetRecipeByIdAsync(int recipeId, int? userId = null)
        {
            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.RecipeIngredients.OrderBy(ri => ri.DisplayOrder))
                .Include(r => r.RecipeSteps.OrderBy(rs => rs.StepNumber))
                    .ThenInclude(s => s.RecipeStepImages.OrderBy(si => si.DisplayOrder))
                .Include(r => r.RecipeImages.OrderBy(ri => ri.DisplayOrder))
                .Include(r => r.RecipeVideos)
                .Include(r => r.Comments)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            if (recipe.Status == "DRAFT" && (userId == null || recipe.AuthorId != userId))
                throw new AppException(ErrorCode.FORBIDDEN, "You don't have permission to view this recipe");

            // Kiểm tra quyền xem công thức bị ẩn: chỉ chủ nhân mới xem được
            if ((recipe.Status == "HIDDEN") && (userId == null || recipe.AuthorId != userId))
                throw new AppException(ErrorCode.FORBIDDEN, "You don't have permission to view this recipe");

            return await _mappingService.MapToResponseDtoAsync(recipe);
        }

        public async Task<RecipeListResponseDto> GetMyRecipesAsync(int userId, string? status = null, int pageNumber = 1, int pageSize = 10, int? viewerId = null)
        {
            var query = _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.RecipeImages)
                .Include(r => r.Favorites)
                .Include(r => r.Ratings)
                .Include(r => r.Comments)
                .Include(r => r.Approvals)
                .Where(r => r.AuthorId == userId);

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(r => r.Status == status.ToUpper());
            }

            var totalCount = await query.CountAsync();
            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            var recipes = await query
                .OrderByDescending(r => r.CreatedAt)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var recipeSummaries = _mappingService.MapToSummaryDtoList(recipes);
            await SetFavoriteFlagsAsync(recipeSummaries, viewerId);

            return new RecipeListResponseDto
            {
                Recipes = recipeSummaries,
                TotalCount = totalCount,
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task<RecipeResponseDto> SubmitRecipeForApprovalAsync(int recipeId, int userId)
        {
            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            _validationService.ValidateOwnership(recipe, userId);
            _validationService.ValidateStatus(recipe, "DRAFT", "submitted");

            var user = await _context.Users.FindAsync(userId);

            if (user != null && user.Level == "TRUSTED")
            {
                recipe.Status = "APPROVED";
                recipe.ApprovedAt = DateTime.Now;

                await _recipeRepository.SaveChangesAsync();

                var approval = new Approval
                {
                    RecipeId = recipeId,
                    ModeratorId = userId,
                    Action = "APPROVED",
                    Reason = "Auto-approved for Trusted User",
                    CreatedAt = DateTime.Now
                };

                _context.Approvals.Add(approval);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Recipe {RecipeId} auto-approved for Trusted User {UserId}", recipeId, userId);
                
                 _vectorSearchService.SyncRecipeAsync(recipeId);
            }
            else
            {
                recipe.Status = "PENDING";
                await _context.SaveChangesAsync();

           
                _logger.LogInformation("Recipe {RecipeId} submitted for approval by User {UserId}", recipeId, userId);

                // Notify moderators
                await _notificationEventService.NotifyModeratorRecipePendingAsync(recipeId);
            }

            return await _mappingService.MapToResponseDtoAsync(recipe);
        }

        public async Task<RecipeListResponseDto> GetRecipesAsync(string? search = null, int? countryId = null,
            string? difficulty = null, int? categoryId = null, int? tagId = null, string? sortBy = null,
            int page = 1, int pageSize = 10, int? userId = null)
        {
            var recipes = await _recipeRepository.GetRecipesAsync(
                userId: null,
                search: search,
                countryId: countryId,
                difficulty: difficulty,
                categoryId: categoryId,
                tagId: tagId,
                status: "APPROVED",
                sortBy: sortBy,
                page: page,
                pageSize: pageSize
            );

            var totalCount = await _recipeRepository.GetRecipesCountAsync(
                userId: null,
                search: search,
                countryId: countryId,
                difficulty: difficulty,
                categoryId: categoryId,
                tagId: tagId,
                status: "APPROVED"
            );

            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
            var recipeSummaries = _mappingService.MapToSummaryDtoList(recipes);
            await SetFavoriteFlagsAsync(recipeSummaries, userId);

            return new RecipeListResponseDto
            {
                Recipes = recipeSummaries,
                TotalCount = totalCount,
                PageNumber = page,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task<List<RecipeSummaryDto>> GetTopRecipesAsync(string? sortBy = null, int limit = 10, int? viewerId = null)
        {
            var recipes = await _recipeRepository.GetTopRecipesAsync(sortBy, limit);
            var summaries = _mappingService.MapToSummaryDtoList(recipes);
            await SetFavoriteFlagsAsync(summaries, viewerId);
            return summaries;
        }

        private async Task SetFavoriteFlagsAsync(List<RecipeSummaryDto> summaries, int? viewerId)
        {
            if (!viewerId.HasValue || summaries.Count == 0)
            {
                return;
            }

            var recipeIds = summaries.Select(s => s.Id).ToList();
            var favoriteIds = await _context.Favorites
                .Where(f => f.UserId == viewerId.Value && recipeIds.Contains(f.RecipeId))
                .Select(f => f.RecipeId)
                .ToListAsync();

            if (favoriteIds.Count == 0)
            {
                return;
            }

            var favoriteSet = favoriteIds.ToHashSet();
            foreach (var summary in summaries)
            {
                summary.IsFavorited = favoriteSet.Contains(summary.Id);
            }
        }

        private async Task AddOrUpdateStepsAsync(int recipeId, List<StepDto>? steps)
        {
            if (steps == null || !steps.Any())
                return;

            var stepEntities = new List<RecipeStep>(steps.Count);

            for (int i = 0; i < steps.Count; i++)
            {
                var stepDto = steps[i];
                var step = new RecipeStep
                {
                    RecipeId = recipeId,
                    StepNumber = i + 1,
                    Title = stepDto.Title,
                    Description = stepDto.Description,
                    EstimatedTime = stepDto.EstimatedTime,
                    CreatedAt = DateTime.Now
                };
                stepEntities.Add(step);
            }

            _recipeRepository.AddRange(stepEntities);
            await _recipeRepository.SaveChangesAsync();

            for (int i = 0; i < steps.Count; i++)
            {
                var stepDto = steps[i];
                var step = stepEntities[i];

                if (stepDto.StepImages != null && stepDto.StepImages.Any())
                {
                    var imageUrls = await _fileService.UploadStepImagesAsync(
                        stepDto.StepImages,
                        recipeId,
                        step.Id,
                        step.StepNumber);

                    for (int j = 0; j < imageUrls.Count; j++)
                    {
                        var stepImage = new RecipeStepImage
                        {
                            StepId = step.Id,
                            ImageUrl = imageUrls[j],
                            DisplayOrder = j
                        };
                        _recipeRepository.Add(stepImage);
                    }
                }
            }
        }

        private async Task AddRecipeImagesAsync(int recipeId, List<IFormFile>? images, int startIndex = 0)
        {
            if (images == null || !images.Any())
                return;

            var imageUrls = await _fileService.UploadRecipeImagesAsync(images, recipeId, startIndex);

            for (int i = 0; i < imageUrls.Count; i++)
            {
                var recipeImage = new RecipeImage
                {
                    RecipeId = recipeId,
                    ImageUrl = imageUrls[i],
                    IsCover = (startIndex == 0 && i == 0),
                    DisplayOrder = startIndex + i
                };
                _recipeRepository.Add(recipeImage);
            }
        }

        private async Task AddRecipeVideosAsync(int recipeId, List<IFormFile>? videos)
        {
            if (videos == null || !videos.Any())
                return;

            foreach (var video in videos)
            {
                var videoUrl = await _fileService.UploadVideoAsync(video, recipeId);

                var recipeVideo = new RecipeVideo
                {
                    RecipeId = recipeId,
                    VideoUrl = videoUrl
                };
                _recipeRepository.Add(recipeVideo);
            }
        }

        public async Task HideRecipeAsync(int recipeId, int userId)
        {
            var recipe = await _context.Recipes.FirstOrDefaultAsync(r => r.Id == recipeId);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            _validationService.ValidateOwnership(recipe, userId);
            _validationService.ValidateStatus(recipe, "APPROVED", "hidden");

            recipe.Status = "HIDDEN";
            recipe.UpdatedAt = DateTime.Now;
            await _recipeRepository.SaveChangesAsync();
        }

        public async Task UnhideRecipeAsync(int recipeId, int userId)
        {
            var recipe = await _context.Recipes.FirstOrDefaultAsync(r => r.Id == recipeId);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            _validationService.ValidateOwnership(recipe, userId);

            recipe.Status = "APPROVED";
            recipe.UpdatedAt = DateTime.Now;
            await _recipeRepository.SaveChangesAsync();
        }
    }
}
