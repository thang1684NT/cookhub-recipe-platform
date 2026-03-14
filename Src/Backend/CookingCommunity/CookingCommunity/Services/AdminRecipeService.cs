using AutoMapper;
using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using CookingCommunity.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class AdminRecipeService : IAdminRecipeService
    {
        private readonly IRecipeRepository _recipeRepo;
        private readonly IMapper _mapper;
        private readonly CookingCommunityContext _context;
        private readonly INotificationEventService _notificationEventService;

        public AdminRecipeService(
            IRecipeRepository recipeRepo,
            IMapper mapper,
            CookingCommunityContext context,
            INotificationEventService notificationEventService)
        {
            _recipeRepo = recipeRepo;
            _mapper = mapper;
            _context = context;
            _notificationEventService = notificationEventService;
        }


        public async Task HardDeleteRecipe(int recipeId)
        {
            // (optional) validate id
            if (recipeId <= 0)
            {
                throw new ArgumentException("Invalid recipe id");
            }

            // call repository
            await _recipeRepo.DeleteAsync(recipeId);
        }
        // 1. LỊCH SỬ DUYỆT (có filter ngày + search + action)
        public async Task<ApiResponse<PagedResponse<ApprovalResponse>>> GetApprovalHistoryAsync(
            int page, int pageSize, string? search = null,
            DateTime? fromDate = null, DateTime? toDate = null, string? action = null)
        {
            var paged = await _recipeRepo.GetApprovalHistoryAsync(page, pageSize, search, fromDate, toDate, action);
            var dtos = new List<ApprovalResponse>();

            foreach (var approval in paged.Data)
            {
                var recipeId = approval.Recipe.Id;
                var dto = new ApprovalResponse
                {
                    RecipeId = recipeId,
                    RecipeTitle = approval.Recipe.Title,
                    ModeratorName = approval.Moderator.Username,
                    Action = approval.Action,
                    Reason = approval.Reason,
                    CreatedAt = (DateTime)approval.CreatedAt,
                    ThumbnailUrl = GetThumbnailUrl(approval.Recipe),
                    LikeCount = await _context.Favorites.CountAsync(f => f.RecipeId == recipeId),
                    CommentCount = await _context.Comments.CountAsync(c => c.RecipeId == recipeId),
                    ReportCount = await _context.Reports.CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == recipeId)
                };
                dtos.Add(dto);
            }

            var response = new PagedResponse<ApprovalResponse>
            {
                Data = dtos,
                Total = paged.Total,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<PagedResponse<ApprovalResponse>>.Success(response);
        }

        // 2. DANH SÁCH CÔNG THỨC ADMIN (có filter ngày + status + search)



        public async Task<ApiResponse<PagedResponse<RecipeAdminResponse>>> GetRecipesAsync(string? search, string? status, int page, int pageSize)
        {
            var paged = await _recipeRepo.GetAdminRecipesAsync(search, status, page, pageSize);
            var dtos = _mapper.Map<List<RecipeAdminResponse>>(paged.Data);

            // Gán thủ công: ThumbnailUrl, LikeCount, CommentCount, ReportCount
            for (int i = 0; i < paged.Data.Count; i++)
            {
                var recipe = paged.Data[i];
                var dto = dtos[i];

                dto.ThumbnailUrl = GetThumbnailUrl(recipe);
                dto.LikeCount = recipe.Favorites.Count;
                dto.CommentCount = recipe.Comments.Count;

                // Đếm báo cáo
                var reportCount = await _context.Reports
                    .CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == recipe.Id);
                dto.ReportCount = reportCount;

            }

            var response = new PagedResponse<RecipeAdminResponse>
            {
                Data = dtos,
                Total = paged.Total,
                Page = paged.Page,
                PageSize = paged.PageSize
            };

            return ApiResponse<PagedResponse<RecipeAdminResponse>>.Success(response);
        }



        // 3. CHI TIẾT CÔNG THỨC (dùng entity đầy đủ)



        public async Task<ApiResponse<RecipeDetailResponse>> GetRecipeDetailAsync(int id)
        {
            var recipe = await _recipeRepo.GetRecipeDetailEntityAsync(id);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            var likeCount = await _context.Favorites.CountAsync(f => f.RecipeId == id);
            var commentCount = await _context.Comments.CountAsync(c => c.RecipeId == id);
            var reportCount = await _context.Reports.CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == id);

            var dto = new RecipeDetailResponse
            {
                Id = recipe.Id,
                Title = recipe.Title,
                Description = recipe.Description,
                ThumbnailUrl = GetThumbnailUrl(recipe),
                AuthorId = recipe.AuthorId,
                AuthorName = recipe.Author.FullName ?? recipe.Author.Username,
                AuthorUsername = recipe.Author.Username,
                CountryId = recipe.CountryId,
                CountryName = recipe.Country?.Name,
                Difficulty = recipe.Difficulty,
                CookingTime = recipe.CookingTime ?? 0,
                ServingSize = recipe.ServingSize ?? 0,
                Status = recipe.Status ?? "DRAFT",
                CreatedAt = recipe.CreatedAt,

                ApprovedAt = recipe.ApprovedAt,
                UpdatedAt = recipe.UpdatedAt,
                // DÙNG ĐÚNG SKIP NAVIGATION → recipe.Categories, recipe.Tags
                Categories = recipe.Categories.Select(c => new CategoryDto
                {
                    Id = c.Id,
                    Name = c.Name
                }).ToList(),

                Tags = recipe.Tags.Select(t => new TagDto
                {
                    Id = t.Id,
                    Name = t.Name
                }).ToList(),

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
                    }).ToList(),

                Images = recipe.RecipeImages
                    .OrderBy(i => i.DisplayOrder ?? int.MaxValue)
                    .Select(i => new ImageResponseDto
                    {
                        Id = i.Id,
                        ImageUrl = i.ImageUrl ?? "",
                        IsCover = i.IsCover ?? false,
                        DisplayOrder = i.DisplayOrder
                    }).ToList(),

                Videos = recipe.RecipeVideos.Select(v => new VideoResponseDto
                {
                    Id = v.Id,
                    VideoUrl = v.VideoUrl ?? "",
                    Description = v.Description
                }).ToList(),

                LikeCount = likeCount,
                CommentCount = commentCount,
                ReportCount = reportCount
            };

            return ApiResponse<RecipeDetailResponse>.Success(dto);
        }


        // 4. DUYỆT + GỬI THÔNG BÁO
        public async Task<ApiResponse<object>> ApproveRecipeAsync(int id, int moderatorId)
        {
            var success = await _recipeRepo.UpdateStatusAsync(id, "APPROVED", moderatorId);
            if (!success)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            try
            {
                await _notificationEventService.NotifyRecipeApprovedAsync(id);
            }
            catch (Exception ex)
            {
                // Log thôi, không làm fail API
                Console.WriteLine($"[Notify] Approve recipe {id} failed: {ex.Message}");
            }

            return ApiResponse<object>.Success(new { message = "Duyệt thành công" });
        }

        // 5. TỪ CHỐI + GỬI THÔNG BÁO
        public async Task<ApiResponse<object>> RejectRecipeAsync(int id, int moderatorId, CreateApproveRejectRequest request)
        {
            var success = await _recipeRepo.UpdateStatusAsync(id, "REJECTED", moderatorId, request.Reason);
            if (!success)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            try
            {
                await _notificationEventService.NotifyRecipeRejectedAsync(id, request.Reason ?? string.Empty);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] Reject recipe {id} failed: {ex.Message}");
            }

            return ApiResponse<object>.Success(new { message = "Từ chối thành công" });
        }

        // 6. XÓA
        public async Task<ApiResponse<object>> DeleteRecipeAsync(int id)
        {
            var success = await _recipeRepo.DeleteAsync(id);
            if (!success)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            return ApiResponse<object>.Success(new { message = "Xóa thành công" });
        }

        // 7. LỊCH SỬ CỦA 1 CÔNG THỨC
        public async Task<ApiResponse<List<ApprovalResponse>>> GetRecipeHistoryAsync(int recipeId)
        {
            var history = await _recipeRepo.GetRecipeHistoryAsync(recipeId);
            var dtos = new List<ApprovalResponse>();

            foreach (var approval in history)
            {
                var dto = new ApprovalResponse
                {
                    RecipeId = recipeId,
                    RecipeTitle = approval.Recipe.Title,
                    ModeratorName = approval.Moderator.Username,
                    Action = approval.Action,
                    Reason = approval.Reason,
                    CreatedAt = (DateTime)approval.CreatedAt,
                    ThumbnailUrl = GetThumbnailUrl(approval.Recipe),
                    LikeCount = await _context.Favorites.CountAsync(f => f.RecipeId == recipeId),
                    CommentCount = await _context.Comments.CountAsync(c => c.RecipeId == recipeId),
                    ReportCount = await _context.Reports.CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == recipeId)
                };
                dtos.Add(dto);
            }

            return ApiResponse<List<ApprovalResponse>>.Success(dtos);
        }

        // 8. ẨN BÀI VIẾT (HIDE)
        public async Task<ApiResponse<object>> HideRecipeAsync(int id, int moderatorId, string reason)
        {
            var recipe = await _recipeRepo.GetByIdAsync(id);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            recipe.Status = "HIDDEN";
            recipe.UpdatedAt = DateTime.Now;

            var approval = new Approval
            {
                RecipeId = id,
                ModeratorId = moderatorId,
                Action = "REJECTED",
                Reason = $"[HIDDEN BY MOD] {reason}",
                CreatedAt = DateTime.Now
            };

            _context.Approvals.Add(approval);
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Success(new { message = "Đã vô hiệu hóa bài viết" });
        }

        // Helper lấy ảnh thumbnail thông minh
        private string? GetThumbnailUrl(Recipe? recipe)
        {
            if (recipe == null) return null;
            if (!string.IsNullOrEmpty(recipe.ThumbnailUrl))
                return recipe.ThumbnailUrl;

            var cover = recipe.RecipeImages?.FirstOrDefault(img => img.IsCover == true);
            if (cover != null)
                return cover.ImageUrl;

            return recipe.RecipeImages?
                .OrderBy(img => img.DisplayOrder ?? int.MaxValue)
                .FirstOrDefault()?.ImageUrl;
        }





        // ==================== CHỈ CÒN 2 HÀM NÀY LÀ ĐỦ CHO ADMIN - XỊN NHẤT ====================

        public async Task<ApiResponse<PagedResponse<RecipeAdminResponse>>> GetAdminRecipesAsync(
            string? search,
            string? status,
            DateTime? fromDate,
            DateTime? toDate,
            int page,
            int pageSize)
        {
            var paged = await _recipeRepo.GetRecipesFromAdminAsync(search, status, fromDate, toDate, page, pageSize);

            var dtos = _mapper.Map<List<RecipeAdminResponse>>(paged.Data);

            for (int i = 0; i < paged.Data.Count; i++)
            {
                var recipe = paged.Data[i];
                var dto = dtos[i];
                dto.ThumbnailUrl = GetThumbnailUrl(recipe);
                dto.LikeCount = recipe.Favorites?.Count ?? 0;
                dto.CommentCount = recipe.Comments?.Count ?? 0;
                dto.ReportCount = await _context.Reports
                    .CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == recipe.Id);
            }

            var response = new PagedResponse<RecipeAdminResponse>
            {
                Data = dtos,
                Total = paged.Total,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<PagedResponse<RecipeAdminResponse>>.Success(response);
        }

        public async Task<ApiResponse<PagedResponse<ApprovalResponse>>> GetAdminApprovalHistoryAsync(
            int page,
            int pageSize,
            string? search = null,
            DateTime? fromDate = null,
            DateTime? toDate = null,
            string? action = null)
        {
            var paged = await _recipeRepo.GetApprovalHistoryAsync(page, pageSize, search, fromDate, toDate, action);

            var dtos = new List<ApprovalResponse>();
            foreach (var approval in paged.Data)
            {
                var recipeId = approval.Recipe.Id;
                var dto = new ApprovalResponse
                {
                    RecipeId = recipeId,
                    RecipeTitle = approval.Recipe.Title,
                    ModeratorName = approval.Moderator.Username,
                    Action = approval.Action,
                    Reason = approval.Reason,
                    CreatedAt = (DateTime)approval.CreatedAt,
                    ThumbnailUrl = GetThumbnailUrl(approval.Recipe),
                    LikeCount = await _context.Favorites.CountAsync(f => f.RecipeId == recipeId),
                    CommentCount = await _context.Comments.CountAsync(c => c.RecipeId == recipeId),
                    ReportCount = await _context.Reports.CountAsync(r => r.TargetType == "RECIPE" && r.TargetId == recipeId)
                };
                dtos.Add(dto);
            }

            var response = new PagedResponse<ApprovalResponse>
            {
                Data = dtos,
                Total = paged.Total,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<PagedResponse<ApprovalResponse>>.Success(response);
        }


        //===========================================================================



        // ==================== THÊM VÀO ĐÂY - XỬ LÝ REPORT (6 HÀM) ====================

        public async Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId)
        {
            var reports = await _recipeRepo.GetRecipeReportsAsync(recipeId);
            var dtos = _mapper.Map<List<ReportResponse>>(reports);

            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            foreach (var dto in dtos)
            {
                var report = reports.First(r => r.Id == dto.Id);
                dto.TargetId = report.TargetId;
                dto.TargetName = recipe?.Title ?? "Công thức đã xóa";
                dto.AuthorUsername = recipe?.Author?.Username;
                dto.HandledByUsername = report.HandledByNavigation?.Username;
                dto.HandledAt = report.HandledAt;
            }

            return ApiResponse<List<ReportResponse>>.Success(dtos);
        }

        public async Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason)
        {
            var report = await _context.Reports.FindAsync(reportId);
            if (report == null || report.TargetType != "RECIPE")
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            report.Status = isValid ? "RESOLVED" : "REJECTED";
            report.HandledBy = moderatorId;
            report.HandledReason = reason;
            report.HandledAt = DateTime.Now;

            if (isValid)
            {
                var recipe = await _context.Recipes.FindAsync(report.TargetId);
                if (recipe != null)
                {
                    recipe.Status = "HIDDEN";
                    recipe.UpdatedAt = DateTime.Now;

                    // Ghi log ẩn bài do report
                    var approval = new Approval
                    {
                        RecipeId = recipe.Id,
                        ModeratorId = moderatorId,
                        Action = "HIDDEN",
                        Reason = $"[REPORT RESOLVED] {reason}",
                        CreatedAt = DateTime.Now
                    };
                    _context.Approvals.Add(approval);
                }
            }

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Success(new { message = isValid ? "Đã ẩn bài viết vi phạm" : "Đã từ chối báo cáo" });
        }

        public async Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason)
            => await ResolveReportAsync(reportId, moderatorId, false, reason);

        public async Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId)
        {
            var report = await _context.Reports.FindAsync(reportId);
            if (report == null || report.TargetType != "RECIPE")
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            if (report.Status != "PENDING")
                throw new AppException(ErrorCode.RECIPE_BEEN_Processed);

            report.Status = "REVIEWING";
            report.HandledBy = moderatorId;
            report.HandledAt = DateTime.Now;

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Success(new { message = "Đã nhận xử lý báo cáo" });
        }

        public async Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync()
            => await GetPendingReportsInternalAsync();

        public async Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync()
            => await GetPendingReportsInternalAsync();

        private async Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsInternalAsync()
        {
            var grouped = await _context.Reports
                .Where(r => r.TargetType == "RECIPE" && (r.Status == "PENDING" || r.Status == "REVIEWING"))
                .GroupBy(r => new { r.TargetType, r.TargetId })
                .Select(g => new GroupedReportResponse
                {
                    TargetType = g.Key.TargetType,
                    TargetId = g.Key.TargetId,
                    ReportCount = g.Count(),
                    LastReportedAt = (DateTime)g.Max(r => r.CreatedAt),
                    Status = g.Any(r => r.Status == "PENDING") ? "PENDING" : "REVIEWING"
                })
                .OrderByDescending(g => g.LastReportedAt)
                .ToListAsync();

            foreach (var item in grouped)
            {
                var recipe = await _context.Recipes.FindAsync(item.TargetId);
                if (recipe != null)
                {
                    item.TargetName = recipe.Title;
                    var author = await _context.Users.FindAsync(recipe.AuthorId);
                    item.AuthorUsername = author?.Username;
                }
                else
                {
                    item.TargetName = "Đã bị xóa";
                }
            }

            return ApiResponse<List<GroupedReportResponse>>.Success(grouped);
        }


    }
}