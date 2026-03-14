using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface IModeratorService
    {
        Task<ApiResponse<object>> ApproveRecipeAsync(int id, int moderatorId);
        Task<ApiResponse<object>> RejectRecipeAsync(int id, int moderatorId, CreateApproveRejectRequest request);
        Task<ApiResponse<object>> DeleteRecipeAsync(int id);

        Task<ApiResponse<List<ApprovalResponse>>> GetRecipeHistoryAsync(int recipeId);
        Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId);

        Task<ApiResponse<object>> HideRecipeAsync(int id, int moderatorId, string reason);
        Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason);
        Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason);
        Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId);

        Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync();
        Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync();
        Task<ApiResponse<ModeratorReportListResponse>> GetAllReportsAsync(int page = 1, int pageSize = 10, string? search = null, string? typeFilter = null, string? statusFilter = null);

        Task<ApiResponse<object>> DeleteCommentAsync(int commentId, int moderatorId);
        Task<ApiResponse<object>> SendNotificationAsync(int userId, int moderatorId, string message);
        Task<ApiResponse<ReportStatisticsResponse>> GetReportStatisticsAsync();
        Task<ApiResponse<ModeratorDashboardResponse>> GetDashboardStatisticsAsync(string? dateFilter = "today", int? moderatorId = null);

        // MỚI: xem danh sách công thức cho moderator
        Task<RecipeListResponseDto> GetRecipesForModerationAsync(string? search, string? status, int? categoryId, string? sortBy, int page, int pageSize, int? moderatorId = null);
        Task<ApiResponse<object>> BanUserAsync(int userId, int moderatorId);
    }
}
