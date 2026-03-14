using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Enums;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class NotificationService : INotificationService
    {
        private readonly INotificationRepository _notificationRepository;
        private readonly IMapper _mapper;
        private readonly ILogger<NotificationService> _logger;

        public NotificationService(
            INotificationRepository notificationRepository,
            IMapper mapper,
            ILogger<NotificationService> logger)
        {
            _notificationRepository = notificationRepository;
            _mapper = mapper;
            _logger = logger;
        }

        public async Task<ApiResponse<NotificationDto>> CreateNotificationAsync(CreateNotificationRequestDto request)
        {
            try
            {
                // Validate notification type
                if (!string.IsNullOrEmpty(request.Type) && !NotificationTypes.IsValidType(request.Type))
                {
                    return ApiResponse<NotificationDto>.Fail("Invalid notification type", 400);
                }

                var notification = new Notification
                {
                    UserId = request.UserId,
                    Message = request.Message,
                    Type = request.Type ?? NotificationTypes.RECIPE_APPROVED
                };

                var createdNotification = await _notificationRepository.CreateNotificationAsync(notification);
                var notificationDto = _mapper.Map<NotificationDto>(createdNotification);

                return ApiResponse<NotificationDto>.Success(notificationDto, "Notification created successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating notification");
                return ApiResponse<NotificationDto>.Fail("Failed to create notification", 500);
            }
        }

        public async Task<ApiResponse<NotificationDto>> GetNotificationByIdAsync(int id)
        {
            try
            {
                var notification = await _notificationRepository.GetNotificationByIdAsync(id);
                if (notification == null)
                {
                    return ApiResponse<NotificationDto>.Fail("Notification not found", 404);
                }

                var notificationDto = _mapper.Map<NotificationDto>(notification);
                return ApiResponse<NotificationDto>.Success(notificationDto, "Notification retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting notification {id}");
                return ApiResponse<NotificationDto>.Fail("Failed to get notification", 500);
            }
        }

        public async Task<ApiResponse<IEnumerable<NotificationDto>>> GetUserNotificationsAsync(int userId, int page = 1, int pageSize = 10)
        {
            try
            {
                var notifications = await _notificationRepository.GetUserNotificationsAsync(userId, page, pageSize);
                var notificationDtos = _mapper.Map<IEnumerable<NotificationDto>>(notifications);

                return ApiResponse<IEnumerable<NotificationDto>>.Success(notificationDtos, "User notifications retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting notifications for user {userId}");
                return ApiResponse<IEnumerable<NotificationDto>>.Fail("Failed to get user notifications", 500);
            }
        }

        public async Task<ApiResponse<IEnumerable<NotificationDto>>> GetNotificationsByTypeAsync(int userId, string type, int page = 1, int pageSize = 10)
        {
            try
            {
                if (!NotificationTypes.IsValidType(type))
                {
                    return ApiResponse<IEnumerable<NotificationDto>>.Fail("Invalid notification type", 400);
                }

                var notifications = await _notificationRepository.GetNotificationsByTypeAsync(userId, type, page, pageSize);
                var notificationDtos = _mapper.Map<IEnumerable<NotificationDto>>(notifications);

                return ApiResponse<IEnumerable<NotificationDto>>.Success(notificationDtos, $"Notifications of type {type} retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting notifications by type {type} for user {userId}");
                return ApiResponse<IEnumerable<NotificationDto>>.Fail("Failed to get notifications by type", 500);
            }
        }

        public async Task<ApiResponse<int>> GetUnreadCountAsync(int userId)
        {
            try
            {
                var count = await _notificationRepository.GetUnreadCountAsync(userId);
                return ApiResponse<int>.Success(count, "Unread count retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting unread count for user {userId}");
                return ApiResponse<int>.Fail("Failed to get unread count", 500);
            }
        }

        public async Task<ApiResponse<object>> MarkAsReadAsync(int notificationId)
        {
            try
            {
                var success = await _notificationRepository.MarkAsReadAsync(notificationId);
                if (!success)
                {
                    return ApiResponse<object>.Fail("Notification not found", 404);
                }

                return ApiResponse<object>.Success(null, "Notification marked as read successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error marking notification {notificationId} as read");
                return ApiResponse<object>.Fail("Failed to mark notification as read", 500);
            }
        }

        public async Task<ApiResponse<object>> MarkMultipleAsReadAsync(BulkMarkAsReadRequestDto request)
        {
            try
            {
                var success = await _notificationRepository.MarkMultipleAsReadAsync(request.NotificationIds);
                if (!success)
                {
                    return ApiResponse<object>.Fail("Failed to mark notifications as read", 500);
                }

                return ApiResponse<object>.Success(null, $"{request.NotificationIds.Count} notifications marked as read successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking multiple notifications as read");
                return ApiResponse<object>.Fail("Failed to mark notifications as read", 500);
            }
        }

        public async Task<ApiResponse<object>> MarkAllAsReadAsync(int userId)
        {
            try
            {
                var success = await _notificationRepository.MarkAllAsReadAsync(userId);
                if (!success)
                {
                    return ApiResponse<object>.Fail("Failed to mark all notifications as read", 500);
                }

                return ApiResponse<object>.Success(null, "All notifications marked as read successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error marking all notifications as read for user {userId}");
                return ApiResponse<object>.Fail("Failed to mark all notifications as read", 500);
            }
        }

        public async Task<ApiResponse<object>> DeleteNotificationAsync(int id)
        {
            try
            {
                var success = await _notificationRepository.DeleteNotificationAsync(id);
                if (!success)
                {
                    return ApiResponse<object>.Fail("Notification not found", 404);
                }

                return ApiResponse<object>.Success(null, "Notification deleted successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting notification {id}");
                return ApiResponse<object>.Fail("Failed to delete notification", 500);
            }
        }

        public async Task<ApiResponse<object>> DeleteReadNotificationsAsync(int userId)
        {
            try
            {
                var success = await _notificationRepository.DeleteReadNotificationsAsync(userId);
                if (!success)
                {
                    return ApiResponse<object>.Fail("No read notifications to delete", 404);
                }

                return ApiResponse<object>.Success(null, "Read notifications deleted successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting read notifications for user {userId}");
                return ApiResponse<object>.Fail("Failed to delete read notifications", 500);
            }
        }

        public async Task<ApiResponse<object>> DeleteAllNotificationsAsync(int userId)
        {
            try
            {
                var success = await _notificationRepository.DeleteAllNotificationsAsync(userId);
                if (!success)
                {
                    return ApiResponse<object>.Fail("No notifications to delete", 404);
                }

                return ApiResponse<object>.Success(null, "All notifications deleted successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting all notifications for user {userId}");
                return ApiResponse<object>.Fail("Failed to delete all notifications", 500);
            }
        }

        public async Task<ApiResponse<PagedResponse<NotificationDto>>> GetModeratorNotificationsAsync(int page = 1, int pageSize = 10)
        {
            try
            {
                var (notifications, totalCount) = await _notificationRepository.GetModeratorNotificationsAsync(page, pageSize);
                var notificationDtos = _mapper.Map<IEnumerable<NotificationDto>>(notifications);

                var pagedResponse = new PagedResponse<NotificationDto>
                {
                    Data = notificationDtos.ToList(),
                    Total = totalCount,
                    Page = page,
                    PageSize = pageSize
                };

                return ApiResponse<PagedResponse<NotificationDto>>.Success(pagedResponse, "Moderator notifications retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting moderator notifications");
                return ApiResponse<PagedResponse<NotificationDto>>.Fail("Failed to get moderator notifications", 500);
            }
        }




        //============================duy==============================================

        public Task<List<AdminAlertDto>> GetSystemAlertsAsync()
            => _notificationRepository.GetSystemAlertsAsync();

        public async Task<int> GetSystemAlertCountAsync()
        {
            var alerts = await _notificationRepository.GetSystemAlertsAsync();
            return alerts.Sum(a => a.Count);
        }

        // NotificationService.cs – COPY NGUYÊN CÁI NÀY ĐÈ VÀO FILE CỦA MÀY

        // GỬI CHO TẤT CẢ ADMIN + MODERATOR
        // THÊM VÀO CUỐI CLASS NotificationService

        private async Task SendToAdminsAndModsAsync(string message, string type)
        {
            var adminModIds = await _notificationRepository.GetAdminAndModeratorIdsAsync();

            var notifications = adminModIds.Select(id => new Notification
            {
                UserId = id,
                Message = message,
                Type = type,
                IsRead = false,
                CreatedAt = DateTime.Now
            }).ToList();

            foreach (var n in notifications)
            {
                await _notificationRepository.CreateNotificationAsync(n);
            }
        }
        // Trong NotificationService.cs – THAY TOÀN BỘ HÀM NÀY
        public async Task SendAdminRecipePendingAlertAsync(string recipeTitle, string username, int totalPending, int creatorUserId)
        {
            var message = $"Công thức '{recipeTitle}' của @{username} cần phê duyệt!";
            var adminModIds = await _notificationRepository.GetAdminAndModeratorIdsAsync();

            foreach (var adminId in adminModIds)
            {
                // BỎ QUA CHÍNH NGƯỜI TẠO – DÙ LÀ ADMIN HAY MOD
                if (adminId == creatorUserId)
                    continue;

                // ÉP BUỘC CHỈ LẤY CÁI CHƯA ĐỌC THÔI – ĐÂY LÀ CHÌA KHÓA!
                var unreadNotifications = await _notificationRepository
                    .GetUserNotificationsAsync(adminId, 1, 1000); // vẫn dùng hàm cũ

                bool alreadyExists = unreadNotifications
                    .Where(n => (bool)!n.IsRead) // CHỈ LỌC NHỮNG CÁI CHƯA ĐỌC
                    .Any(n => n.Type == "RECIPE_PENDING" && n.Message == message);

                if (!alreadyExists)
                {
                    await _notificationRepository.CreateNotificationAsync(new Notification
                    {
                        UserId = adminId,
                        Message = message,
                        Type = "RECIPE_PENDING",
                        IsRead = false,
                        CreatedAt = DateTime.Now
                    });
                }
            }

            _logger.LogInformation("Đã gửi thông báo RECIPE_PENDING cho {Count} admin/mod (loại trừ người tạo {CreatorId})",
                adminModIds.Count(a => a != creatorUserId), creatorUserId);
        }
        public async Task SendAdminReportPendingAlertAsync(int reportId, string reportType, string reportedEntityTitle, string reporterUsername, string reason)
        {
            var message = reportType.ToUpper() switch
            {
                "RECIPE" => $"Báo cáo công thức '{reportedEntityTitle}' của @{reporterUsername}: {reason}",
                "COMMENT" => $"Báo cáo bình luận của @{reporterUsername}: \"{reason}\"",
                "USER" => $"Báo cáo tài khoản @{reportedEntityTitle}: {reason}",
                _ => $"Có báo cáo mới cần xử lý (ID: #{reportId})"
            };

            var adminModIds = await _notificationRepository.GetAdminAndModeratorIdsAsync();

            foreach (var adminId in adminModIds)
            {
                // Kiểm tra trùng theo reportId
                var existing = await _notificationRepository.GetUserNotificationsAsync(adminId, 1, 1000);
                bool alreadyExists = existing
                    .Any(n => n.Message.Contains($"#{reportId}"));

                if (!alreadyExists)
                {
                    var notificationType = reportType.ToUpper() switch
                    {
                        "RECIPE" => NotificationTypes.REPORT_RECIPE,
                        "COMMENT" => NotificationTypes.REPORT_COMMENT,
                        "USER" => NotificationTypes.REPORT_USER,
                        _ => NotificationTypes.REPORT_RECIPE
                    };

                    await _notificationRepository.CreateNotificationAsync(new Notification
                    {
                        UserId = adminId,
                        Message = message,
                        Type = notificationType,
                        IsRead = false,
                        CreatedAt = DateTime.Now
                    });
                }
            }

            _logger.LogInformation("Đã gửi thông báo REPORT cho report #{ReportId}", reportId);
        }

        public async Task SendAdminNewUserAlertAsync(string username)
        {
            await SendToAdminsAndModsAsync($"Người dùng mới đăng ký: {username}", "NEW_USER");
        }

        // Thêm vào cuối class NotificationService
        public async Task<bool> DeleteAdminAlertsAsync(int userId)
        {
            return await _notificationRepository.DeleteAdminAlertsAsync(userId);
        }
        public async Task<List<AdminAlertDto>> GetAdminSystemAlertsAsync(int userId)
        {
            var rawAlerts = await _notificationRepository.GetAllAdminAlertsWithReadStatusAsync(userId);

            var result = rawAlerts.Select(alert => new AdminAlertDto
            {
                Type = alert.Type switch
                {
                    NotificationTypes.RECIPE_PENDING => alert.IsRead == true ? "warning" : "danger",
                    NotificationTypes.REPORT_RECIPE or
                    NotificationTypes.REPORT_COMMENT or
                    NotificationTypes.REPORT_USER => alert.IsRead == true ? "warning" : "danger",
                    "NEW_USER" => alert.IsRead == true ? "info" : "danger",
                    _ => "warning"
                },
                Title = alert.Type switch
                {
                    NotificationTypes.RECIPE_PENDING => "Công thức chờ duyệt",
                    NotificationTypes.REPORT_RECIPE => "Báo cáo công thức",
                    NotificationTypes.REPORT_COMMENT => "Báo cáo bình luận",
                    NotificationTypes.REPORT_USER => "Báo cáo tài khoản",
                    "NEW_USER" => "Người dùng mới đăng ký",
                    _ => "Thông báo hệ thống"
                },

                Message = alert.Message ?? "Không có nội dung",
                Count = 1,
                UnreadCount = alert.IsRead == true ? 0 : 1,
                IsAllRead = alert.IsRead == true
            })
            .OrderByDescending(a => a.UnreadCount)
            .ThenByDescending(a => a.Type == "danger")
            .ToList();

          

            return result;
        }

        public async Task<int> GetUnreadAdminAlertCountAsync(int userId)
        {
            return await _notificationRepository.GetUnreadAdminAlertCountAsync(userId);
        }
        public async Task MarkAdminAlertsAsReadAsync(int userId)
        {
            try
            {
                var allAlerts = await _notificationRepository.GetAllAdminAlertsWithReadStatusAsync(userId);

                var unreadIds = allAlerts
                    .Where(n => n.IsRead != true) // null hoặc false → đều là chưa đọc
                    .Select(n => n.Id)
                    .ToList();

                if (unreadIds.Any())
                {
                    await _notificationRepository.MarkMultipleAsReadAsync(unreadIds);
                    _logger.LogInformation($"Đã đánh dấu {unreadIds.Count} admin alerts là đã đọc cho user {userId}");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Lỗi khi đánh dấu admin alerts cho user {userId}");
                throw;
            }
        }
    }
}
