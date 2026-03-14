using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Enums;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class NotificationRepository : INotificationRepository
    {
        private readonly CookingCommunityContext _context;
        private readonly ILogger<NotificationRepository> _logger;

        public NotificationRepository(CookingCommunityContext context, ILogger<NotificationRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<Notification> CreateNotificationAsync(Notification notification)
        {
            try
            {
                notification.CreatedAt = DateTime.Now;
                notification.IsRead = false;

                _context.Notifications.Add(notification);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Created notification {notification.Id} for user {notification.UserId}");
                return notification;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating notification for user {notification.UserId}");
                throw;
            }
        }

        public async Task<Notification?> GetNotificationByIdAsync(int id)
        {
            return await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == id);
        }

        public async Task<IEnumerable<Notification>> GetUserNotificationsAsync(int userId, int page = 1, int pageSize = 10)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<IEnumerable<Notification>> GetNotificationsByTypeAsync(int userId, string type, int page = 1, int pageSize = 10)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId && n.Type == type)
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetUnreadCountAsync(int userId)
        {
            return await _context.Notifications
                .CountAsync(n => n.UserId == userId && n.IsRead == false);
        }

        public async Task<bool> MarkAsReadAsync(int notificationId)
        {
            try
            {
                var notification = await _context.Notifications
                    .FirstOrDefaultAsync(n => n.Id == notificationId);

                if (notification == null)
                    return false;

                notification.IsRead = true;
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Marked notification {notificationId} as read");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error marking notification {notificationId} as read");
                return false;
            }
        }

        public async Task<bool> MarkMultipleAsReadAsync(List<int> notificationIds)
        {
            try
            {
                var notifications = await _context.Notifications
                    .Where(n => notificationIds.Contains(n.Id))
                    .ToListAsync();

                foreach (var notification in notifications)
                {
                    notification.IsRead = true;
                }

                await _context.SaveChangesAsync();
                _logger.LogInformation($"Marked {notifications.Count} notifications as read");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking multiple notifications as read");
                return false;
            }
        }

        public async Task<bool> MarkAllAsReadAsync(int userId)
        {
            try
            {
                var unreadNotifications = await _context.Notifications
                    .Where(n => n.UserId == userId && n.IsRead == false)
                    .ToListAsync();

                foreach (var notification in unreadNotifications)
                {
                    notification.IsRead = true;
                }

                await _context.SaveChangesAsync();
                _logger.LogInformation($"Marked all notifications as read for user {userId}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error marking all notifications as read for user {userId}");
                return false;
            }
        }

        public async Task<bool> DeleteNotificationAsync(int id)
        {
            try
            {
                var notification = await _context.Notifications
                    .FirstOrDefaultAsync(n => n.Id == id);

                if (notification == null)
                    return false;

                _context.Notifications.Remove(notification);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Deleted notification {id}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting notification {id}");
                return false;
            }
        }

        public async Task<bool> DeleteReadNotificationsAsync(int userId)
        {
            try
            {
                var readNotifications = await _context.Notifications
                    .Where(n => n.UserId == userId && n.IsRead == true)
                    .ToListAsync();

                if (!readNotifications.Any())
                {
                    return false;
                }

                _context.Notifications.RemoveRange(readNotifications);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Deleted {readNotifications.Count} read notifications for user {userId}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting read notifications for user {userId}");
                return false;
            }
        }

        public async Task<bool> DeleteAllNotificationsAsync(int userId)
        {
            try
            {
                var allNotifications = await _context.Notifications
                    .Where(n => n.UserId == userId)
                    .ToListAsync();

                if (!allNotifications.Any())
                {
                    return false;
                }

                _context.Notifications.RemoveRange(allNotifications);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Deleted {allNotifications.Count} notifications for user {userId}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting all notifications for user {userId}");
                return false;
            }
        }

        public async Task<(IEnumerable<Notification>, int)> GetModeratorNotificationsAsync(int page = 1, int pageSize = 10)
        {
            var query = _context.Notifications
                .AsNoTracking()
                .Where(n => n.Type != null && NotificationTypes.ModeratorNotificationTypes.Contains(n.Type))
                .OrderByDescending(n => n.CreatedAt ?? DateTime.MinValue);

            var totalCount = await query.CountAsync();

            var notifications = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (notifications, totalCount);
        }



        //======================duy==================================================================
        public async Task<List<AdminAlertDto>> GetSystemAlertsAsync()
        {
            var alerts = new List<AdminAlertDto>();

            var pendingRecipes = await _context.Recipes.CountAsync(r => r.Status == "PENDING");
            if (pendingRecipes > 0)
            {
                alerts.Add(new AdminAlertDto
                {
                    Type = pendingRecipes >= 10 ? "danger" : "warning",
                    Title = "Công thức chờ duyệt",
                    Message = $"Có {pendingRecipes} công thức đang chờ duyệt",
                    Count = pendingRecipes
                });
            }

            var pendingReports = await _context.Reports
                .CountAsync(r => r.Status == "PENDING" || r.Status == "REVIEWING");
            if (pendingReports > 0)
            {
                alerts.Add(new AdminAlertDto
                {
                    Type = pendingReports >= 5 ? "danger" : "warning",
                    Title = "Báo cáo cần xử lý",
                    Message = $"Có {pendingReports} báo cáo đang chờ xử lý",
                    Count = pendingReports
                });
            }

            return alerts;
        }



        public async Task<List<int>> GetAdminAndModeratorIdsAsync()
        {
            return await _context.Users
                .Where(u => u.RoleId == 3) // Moderator + Admin
                .Select(u => u.Id)
                .ToListAsync();
        }


        // Trong NotificationRepository.cs – THAY TOÀN BỘ HÀM NÀY
        public async Task<List<Notification>> GetUnreadAdminAlertsAsync(int userId)
        {
            var adminModIds = await _context.Users
                .Where(u => u.RoleId == 3) 
                .Select(u => u.Id)
                .ToListAsync();

            return await _context.Notifications
                .Where(n => adminModIds.Contains(n.UserId)
                         && n.IsRead == false
                         && (n.Type == NotificationTypes.RECIPE_PENDING || n.Type == "REPORT_PENDING"))
                .OrderByDescending(n => n.CreatedAt)
                .ToListAsync();
        }


        // Trong NotificationRepository.cs – implement siêu ngắn

        public async Task<Notification?> GetRecipePendingSummaryAsync()
        {
            return await _context.Notifications
                .FirstOrDefaultAsync(n =>
                    n.Type == NotificationTypes.RECIPE_PENDING_SUMMARY &&
                    n.UserId == 0);
        }

        public async Task UpdateRecipePendingSummaryAsync(int notificationId, string newMessage)
        {
            var notification = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == 0);

            if (notification != null)
            {
                notification.Message = newMessage;
                notification.IsRead = false;
                notification.CreatedAt = DateTime.Now; // đẩy lên đầu danh sách

                _context.Notifications.Update(notification);
                await _context.SaveChangesAsync();
            }
        }

        public async Task<bool> DeleteAdminAlertsAsync(int userId)
        {
            try
            {
                var adminAlerts = await _context.Notifications
                    .Where(n => n.UserId == userId
                             && (n.Type == NotificationTypes.RECIPE_PENDING
                                 || n.Type == NotificationTypes.REPORT_RECIPE
                                 || n.Type == NotificationTypes.REPORT_COMMENT
                                 || n.Type == NotificationTypes.REPORT_USER))
                    .ToListAsync();

                if (!adminAlerts.Any())
                    return false;

                _context.Notifications.RemoveRange(adminAlerts);
                await _context.SaveChangesAsync();

                _logger.LogInformation($"Đã xóa {adminAlerts.Count} admin alerts (recipe + report) cho user {userId}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Lỗi khi xóa admin alerts cho user {userId}");
                throw;
            }
        }
        public async Task<List<Notification>> GetAllAdminAlertsAsync(int userId)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId
                         && (n.Type == "RECIPE_PENDING" || n.Type == "REPORT_PENDING" || n.Type == "NEW_USER"))
                .OrderByDescending(n => n.CreatedAt)
                .Take(50)
                .ToListAsync();
        }


        public async Task<List<Notification>> GetAllAdminAlertsWithReadStatusAsync(int userId)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId
                         && (n.Type == NotificationTypes.RECIPE_PENDING
                             || n.Type == NotificationTypes.REPORT_RECIPE
                             || n.Type == NotificationTypes.REPORT_COMMENT
                             || n.Type == NotificationTypes.REPORT_USER
                             || n.Type == "NEW_USER"))
                .OrderByDescending(n => n.CreatedAt)
                .Take(50)
                .ToListAsync();
        }

        public async Task<int> GetUnreadAdminAlertCountAsync(int userId)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId
                         && n.IsRead != true
                         && (n.Type == NotificationTypes.RECIPE_PENDING
                             || n.Type == NotificationTypes.REPORT_RECIPE
                             || n.Type == NotificationTypes.REPORT_COMMENT
                             || n.Type == NotificationTypes.REPORT_USER
                             || n.Type == "NEW_USER"))
                .CountAsync();
        }
    }
}
