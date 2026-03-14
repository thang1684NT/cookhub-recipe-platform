using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface INotificationService
    {
        Task<ApiResponse<NotificationDto>> CreateNotificationAsync(CreateNotificationRequestDto request);
        Task<ApiResponse<NotificationDto>> GetNotificationByIdAsync(int id);
        Task<ApiResponse<IEnumerable<NotificationDto>>> GetUserNotificationsAsync(int userId, int page = 1, int pageSize = 10);
        Task<ApiResponse<IEnumerable<NotificationDto>>> GetNotificationsByTypeAsync(int userId, string type, int page = 1, int pageSize = 10);
        Task<ApiResponse<int>> GetUnreadCountAsync(int userId);
        Task<ApiResponse<object>> MarkAsReadAsync(int notificationId);
        Task<ApiResponse<object>> MarkMultipleAsReadAsync(BulkMarkAsReadRequestDto request);
        Task<ApiResponse<object>> MarkAllAsReadAsync(int userId);
        Task<ApiResponse<object>> DeleteNotificationAsync(int id);
        Task<ApiResponse<object>> DeleteReadNotificationsAsync(int userId);
        Task<ApiResponse<object>> DeleteAllNotificationsAsync(int userId);



        Task SendAdminRecipePendingAlertAsync(string recipeTitle, string username, int totalPending, int creatorUserId);
        Task SendAdminReportPendingAlertAsync(int reportId, string reportType, string reportedEntityTitle, string reporterUsername, string reason);
        Task<List<AdminAlertDto>> GetAdminSystemAlertsAsync(int userId);
        Task<List<AdminAlertDto>> GetSystemAlertsAsync();
        Task<int> GetSystemAlertCountAsync();
        Task<bool> DeleteAdminAlertsAsync(int userId);
        Task MarkAdminAlertsAsReadAsync(int userId);
        Task<int> GetUnreadAdminAlertCountAsync(int userId);

        Task<ApiResponse<PagedResponse<NotificationDto>>> GetModeratorNotificationsAsync(int page = 1, int pageSize = 10);
    }
}
