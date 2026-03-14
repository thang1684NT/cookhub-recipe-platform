using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface IReportService
    {

        Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId);
        Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason);
        Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason);
        Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId);
        Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync();
        Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync();
        Task<ApiResponse<PagedResponse<ReportResponse>>> GetProcessedReportsAsync(
            int page, int pageSize, string? search = null,
            DateTime? fromDate = null, DateTime? toDate = null, string? action = null);


        Task<ApiResponse<List<Report>>> GetReportsByTargetAsync(int targetId, string? targetType = null);
        Task<ApiResponse<ReportDetailResponse>> GetReportsByTargetDetailAsync(int targetId, string targetType);
        Task<ApiResponse<List<ReportSummaryResponse>>> GetGroupedPendingReportsAsync();
    }
}
