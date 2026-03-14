using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IUserReportHistoryService
    {
        Task<ApiResponse<PagedUserReportHistoryDto>> GetMyReportsAsync(
            int userId,
            int page = 1,
            int pageSize = 20,
            string? status = null,
            string? targetType = null);

        Task<ApiResponse<PagedUserReportHistoryDto>> GetReportsAgainstMeAsync(
            int userId,
            int page = 1,
            int pageSize = 20,
            string? status = null,
            string? targetType = null);

        Task<ApiResponse<UserReportHistoryDto>> GetReportDetailAsync(
            int reportId,
            int userId);

        Task<ApiResponse<object>> DeleteMyReportAsync(
            int reportId,
            int userId);
    }
}
