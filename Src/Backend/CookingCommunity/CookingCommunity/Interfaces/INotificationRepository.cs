    using CookingCommunity.DTO.Response;
    using CookingCommunity.Models;

    namespace CookingCommunity.Interfaces
    {
        public interface INotificationRepository
        {
            Task<Notification> CreateNotificationAsync(Notification notification);
            Task<Notification?> GetNotificationByIdAsync(int id);
            Task<IEnumerable<Notification>> GetUserNotificationsAsync(int userId, int page = 1, int pageSize = 10);
            Task<IEnumerable<Notification>> GetNotificationsByTypeAsync(int userId, string type, int page = 1, int pageSize = 10);
            Task<int> GetUnreadCountAsync(int userId);
            Task<bool> MarkAsReadAsync(int notificationId);
            Task<bool> MarkMultipleAsReadAsync(List<int> notificationIds);
            Task<bool> MarkAllAsReadAsync(int userId);
            Task<bool> DeleteNotificationAsync(int id);
            Task<bool> DeleteReadNotificationsAsync(int userId);
            Task<bool> DeleteAllNotificationsAsync(int userId);
        Task<(IEnumerable<Notification>, int)> GetModeratorNotificationsAsync(int page = 1, int pageSize = 10);

        //========================================================
        Task<List<AdminAlertDto>> GetSystemAlertsAsync();
            Task<List<int>> GetAdminAndModeratorIdsAsync();
            Task<List<Notification>> GetUnreadAdminAlertsAsync(int userId);

            Task<Notification?> GetRecipePendingSummaryAsync();
            Task UpdateRecipePendingSummaryAsync(int notificationId, string newMessage);
            Task<bool> DeleteAdminAlertsAsync(int userId);

        Task<List<Notification>> GetAllAdminAlertsWithReadStatusAsync(int userId);
        Task<int> GetUnreadAdminAlertCountAsync(int userId);
    }
    }
