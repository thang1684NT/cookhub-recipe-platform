using CookingCommunity.Controllers;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using CookingCommunity.Models;
using CookingCommunity.Services;

namespace CookingCommunity.Controllers
{
    [Route("api/notifications")]
    [ApiController]
    [Authorize]
    public class NotificationController : ApiBaseController<NotificationController>
    {
        private readonly INotificationService _notificationService;

        public NotificationController(
            ILogger<NotificationController> logger,
            INotificationService notificationService) : base(logger)
        {
            _notificationService = notificationService;
        }

        /// <summary>
        /// Lấy danh sách thông báo của user hiện tại
        /// </summary>
        [HttpGet]
        public Task<IActionResult> GetMyNotifications([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.GetUserNotificationsAsync(userId, page, pageSize);
            });
        }

        /// <summary>
        /// Lấy thông báo theo loại
        /// </summary>
        [HttpGet("type/{type}")]
        public Task<IActionResult> GetNotificationsByType(string type, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.GetNotificationsByTypeAsync(userId, type, page, pageSize);
            });
        }

        /// <summary>
        /// Lấy số lượng thông báo chưa đọc
        /// </summary>
        [HttpGet("unread-count")]
        public Task<IActionResult> GetUnreadCount()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.GetUnreadCountAsync(userId);
            });
        }

        /// <summary>
        /// Đánh dấu một thông báo là đã đọc
        /// </summary>
        [HttpPut("{id}/mark-read")]
        public Task<IActionResult> MarkAsRead(int id)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.MarkAsReadAsync(id);
            });
        }

        /// <summary>
        /// Đánh dấu nhiều thông báo là đã đọc
        /// </summary>
        [HttpPut("mark-read-bulk")]
        public Task<IActionResult> MarkMultipleAsRead([FromBody] BulkMarkAsReadRequestDto request)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.MarkMultipleAsReadAsync(request);
            });
        }

        /// <summary>
        /// Đánh dấu tất cả thông báo là đã đọc
        /// </summary>
        [HttpPut("mark-all-read")]
        public Task<IActionResult> MarkAllAsRead()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.MarkAllAsReadAsync(userId);
            });
        }

        /// <summary>
        /// Xóa một thông báo
        /// </summary>
        [HttpDelete("{id}")]
        public Task<IActionResult> DeleteNotification(int id)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.DeleteNotificationAsync(id);
            });
        }

        /// <summary>
        /// Xóa tất cả thông báo đã đọc của user hiện tại
        /// </summary>
        [HttpDelete("read")]
        public Task<IActionResult> DeleteReadNotifications()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.DeleteReadNotificationsAsync(userId);
            });
        }

        /// <summary>
        /// Xóa tất cả thông báo của user hiện tại
        /// </summary>
        [HttpDelete("all")]
        public Task<IActionResult> DeleteAllNotifications()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _notificationService.DeleteAllNotificationsAsync(userId);
            });
        }

        /// <summary>
        /// Lấy thông báo cho moderator (chỉ dành cho moderator/admin)
        /// </summary>
        [HttpGet("moderator")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetModeratorNotifications([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.GetModeratorNotificationsAsync(page, pageSize);
            });
        }

        /// <summary>
        /// Tạo thông báo mới (chỉ dành cho admin - để test)
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public Task<IActionResult> CreateNotification([FromBody] CreateNotificationRequestDto request)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.CreateNotificationAsync(request);
            });
        }

        /// <summary>
        /// Lấy chi tiết một thông báo
        /// </summary>
        [HttpGet("{id}")]
        public Task<IActionResult> GetNotificationById(int id)
        {
            return SafeAction(async () =>
            {
                return await _notificationService.GetNotificationByIdAsync(id);
            });
        }


        //=========================của admin==================================================================================
        [HttpGet("admin/alerts")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetAdminAlerts()
                   => SafeAction(async () =>
                   {
                       var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                       var alerts = await _notificationService.GetAdminSystemAlertsAsync(userId);
                       return ApiResponse<List<AdminAlertDto>>.Success(alerts);
                   });

        // API 2: LẤY SỐ LƯỢNG CHƯA ĐỌC (CHO BADGE)
        [HttpGet("admin/alerts/count")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetAdminAlertCount()
            => SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var count = await _notificationService.GetUnreadAdminAlertCountAsync(userId);
                return ApiResponse<int>.Success(count);
            });

        // API 3: ĐÁNH DẤU ĐÃ ĐỌC (CHỈ CẬP NHẬT IsRead)
        // ✅ CHỈ GỌI SERVICE - KHÔNG GỌI REPOSITORY
        [HttpPost("admin/alerts/mark-as-read")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> MarkAdminAlertsAsRead()
            => SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                // GỌI METHOD MỚI TRONG SERVICE - SẼ TẠO Ở BƯỚC SAU
                await _notificationService.MarkAdminAlertsAsReadAsync(userId);

                return ApiResponse<object>.Success(null, "Đã đánh dấu tất cả là đã đọc");
            });

        // API 4: XÓA HOÀN TOÀN
        [HttpDelete("admin/alerts/clear")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> ClearAdminAlerts()
            => SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var success = await _notificationService.DeleteAdminAlertsAsync(userId);

                if (!success)
                    return ApiResponse<object>.Fail("Không có cảnh báo nào để xóa", 404);

                return ApiResponse<object>.Success(null, "Đã xóa tất cả cảnh báo");
            });
    }
}