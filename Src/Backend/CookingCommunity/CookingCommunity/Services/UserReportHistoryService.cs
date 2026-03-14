using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.Extensions.Logging;

namespace CookingCommunity.Services
{
    public class UserReportHistoryService : IUserReportHistoryService
    {
        private readonly IUserReportHistoryRepository _repository;
        private readonly CookingCommunityContext _context;
        private readonly ILogger<UserReportHistoryService> _logger;

        public UserReportHistoryService(
            IUserReportHistoryRepository repository,
            CookingCommunityContext context,
            ILogger<UserReportHistoryService> logger)
        {
            _repository = repository;
            _context = context;
            _logger = logger;
        }

        public async Task<ApiResponse<PagedUserReportHistoryDto>> GetMyReportsAsync(
            int userId,
            int page = 1,
            int pageSize = 20,
            string? status = null,
            string? targetType = null)
        {
            try
            {
                var reports = await _repository.GetMyReportsAsync(userId, page, pageSize, status, targetType);
                var totalCount = await _repository.GetMyReportsCountAsync(userId, status, targetType);
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var reportDtos = new List<UserReportHistoryDto>();

                foreach (var report in reports)
                {
                    var dto = await MapToDto(report);
                    reportDtos.Add(dto);
                }

                var result = new PagedUserReportHistoryDto
                {
                    Reports = reportDtos,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return ApiResponse<PagedUserReportHistoryDto>.Success(result, "Reports retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting user reports for user {UserId}", userId);
                return ApiResponse<PagedUserReportHistoryDto>.Fail("Failed to retrieve reports", 500);
            }
        }

        public async Task<ApiResponse<PagedUserReportHistoryDto>> GetReportsAgainstMeAsync(
            int userId,
            int page = 1,
            int pageSize = 20,
            string? status = null,
            string? targetType = null)
        {
            try
            {
                var reports = await _repository.GetReportsAgainstMeAsync(userId, page, pageSize, status,targetType);
                var totalCount = await _repository.GetReportsAgainstMeCountAsync(userId, status, targetType);
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var reportDtos = new List<UserReportHistoryDto>();

                foreach (var report in reports)
                {
                    var dto = await MapToDto(report);
                    reportDtos.Add(dto);
                }

                var result = new PagedUserReportHistoryDto
                {
                    Reports = reportDtos,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return ApiResponse<PagedUserReportHistoryDto>.Success(result, "Reports against you retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting reports against user {UserId}", userId);
                return ApiResponse<PagedUserReportHistoryDto>.Fail("Failed to retrieve reports", 500);
            }
        }

        public async Task<ApiResponse<UserReportHistoryDto>> GetReportDetailAsync(int reportId, int userId)
        {
            try
            {
                var report = await _repository.GetReportByIdAsync(reportId);

                if (report == null)
                {
                    return ApiResponse<UserReportHistoryDto>.Fail("Report not found", 404);
                }

                var canView = await CanUserViewReportAsync(report, userId);
                if (!canView)
                {
                    return ApiResponse<UserReportHistoryDto>.Fail("You don't have permission to view this report", 403);
                }

                var dto = await MapToDto(report);

                return ApiResponse<UserReportHistoryDto>.Success(dto, "Report detail retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting report detail {ReportId}", reportId);
                return ApiResponse<UserReportHistoryDto>.Fail("Failed to retrieve report detail", 500);
            }
        }

        public async Task<ApiResponse<object>> DeleteMyReportAsync(int reportId, int userId)
        {
            try
            {
                var report = await _repository.GetReportByIdAsync(reportId);

                if (report == null)
                {
                    return ApiResponse<object>.Fail("Report not found", 404);
                }

                if (report.ReporterId != userId)
                {
                    return ApiResponse<object>.Fail("You can only delete your own reports", 403);
                }

                if (report.Status != "PENDING")
                {
                    return ApiResponse<object>.Fail("Cannot delete a report that has been processed", 400);
                }

                var success = await _repository.DeleteReportAsync(report);

                if (!success)
                {
                    return ApiResponse<object>.Fail("Failed to delete report", 500);
                }

                _logger.LogInformation("Report {ReportId} deleted by user {UserId}", reportId, userId);

                return ApiResponse<object>.Success(null, "Report deleted successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting report {ReportId}", reportId);
                return ApiResponse<object>.Fail("Failed to delete report", 500);
            }
        }

        private async Task<UserReportHistoryDto> MapToDto(Report report)
        {
            var dto = new UserReportHistoryDto
            {
                Id = report.Id,
                TargetType = report.TargetType,
                TargetId = report.TargetId,
                Reason = report.Reason,
                Status = report.Status,
                CreatedAt = report.CreatedAt ?? DateTime.Now,
                HandledAt = report.HandledAt,
                HandledReason = report.HandledReason
            };

            // Populate target info
            await PopulateTargetInfoAsync(dto, report);

            // Populate moderator info
            if (report.HandledBy.HasValue)
            {
                var moderator = await _context.Users.FindAsync(report.HandledBy.Value);
                dto.HandledByUsername = moderator?.Username;
            }

            return dto;
        }

        private async Task PopulateTargetInfoAsync(UserReportHistoryDto dto, Report report)
        {
            switch (report.TargetType)
            {
                case "RECIPE":
                    var recipe = await _context.Recipes.FindAsync(report.TargetId);
                    if (recipe != null)
                    {
                        dto.TargetTitle = recipe.Title;
                    }
                    break;

                case "COMMENT":
                    var comment = await _context.Comments.FindAsync(report.TargetId);
                    if (comment != null)
                    {
                        dto.RecipeId = comment.RecipeId;
                    }
                    break;

                case "USER":
                    var user = await _context.Users.FindAsync(report.TargetId);
                    if (user != null)
                    {
                        dto.TargetUsername = user.Username;
                    }
                    break;
            }
        }

        private async Task<bool> CanUserViewReportAsync(Report report, int userId)
        {
            if (report.ReporterId == userId)
            {
                return true;
            }

            switch (report.TargetType)
            {
                case "USER":
                    return report.TargetId == userId;

                case "RECIPE":
                    var recipe = await _context.Recipes.FindAsync(report.TargetId);
                    return recipe?.AuthorId == userId;

                case "COMMENT":
                    var comment = await _context.Comments.FindAsync(report.TargetId);
                    return comment?.UserId == userId;

                default:
                    return false;
            }
        }
    }
}
