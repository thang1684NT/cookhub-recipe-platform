using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/moderator")]
    [ApiController]
    [Authorize(Policy = "AdminOrModerator")]
    public class ModeratorController : ApiBaseController<ModeratorController>
    {
        private readonly IModeratorService _moderatorService;
        private readonly IAdminRecipeService _adminRecipeService;

        public ModeratorController(
            ILogger<ModeratorController> logger,
            IModeratorService moderatorService,
            IAdminRecipeService adminRecipeService
        ) : base(logger)
        {
            _moderatorService = moderatorService;
            _adminRecipeService = adminRecipeService;
        }

        private int GetCurrentUserId()
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdValue, out int userId))
                throw new UnauthorizedAccessException("Invalid user token");

            return userId;
        }

        // --------------------------
        //  RECIPES MODERATION
        // --------------------------
        [HttpGet("recipes")]
        public Task<IActionResult> GetRecipes([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? search = null, [FromQuery] string? status = null, [FromQuery] int? categoryId = null, [FromQuery] string? sortBy = null, [FromQuery] string view = "personal")
        {
            return SafeAction(async () =>
            {
                int? moderatorId = null;
                if (view == "personal")
                {
                    moderatorId = GetCurrentUserId();
                }
                var result = await _moderatorService.GetRecipesForModerationAsync(search, status, categoryId, sortBy, page, pageSize, moderatorId);
                return ApiResponse<RecipeListResponseDto>.Success(result);
            });
        }

        [HttpGet("recipes/{id}")]
        public Task<IActionResult> GetRecipeDetail(int id)
            => SafeAction(async () => await _adminRecipeService.GetRecipeDetailAsync(id));

        [HttpGet("recipes/{id}/history")]
        public Task<IActionResult> GetRecipeHistory(int id)
            => SafeAction(async () => await _moderatorService.GetRecipeHistoryAsync(id));

        [HttpPost("recipes/{id}/approve")]
        public Task<IActionResult> ApproveRecipe(int id)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.ApproveRecipeAsync(id, moderatorId);
            });
        }

        [HttpPost("recipes/{id}/reject")]
        public Task<IActionResult> RejectRecipe(int id, [FromBody] CreateApproveRejectRequest request)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.RejectRecipeAsync(id, moderatorId, request);
            });
        }

        [HttpPost("recipes/{id}/hide")]
        public Task<IActionResult> HideRecipe(int id, [FromBody] string reason)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.HideRecipeAsync(id, moderatorId, reason);
            });
        }

        [HttpDelete("recipes/{id}")]
        public Task<IActionResult> DeleteRecipe(int id)
            => SafeAction<object>(async () => await _moderatorService.DeleteRecipeAsync(id));

        [HttpPost("users/{id}/ban")]
        public Task<IActionResult> BanUser(int id)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.BanUserAsync(id, moderatorId);
            });
        }

        // --------------------------
        //  REPORTS
        // --------------------------
        [HttpGet("reports/grouped")]
        public Task<IActionResult> GetGroupedReports()
            => SafeAction<List<GroupedReportResponse>>(async () => await _moderatorService.GetGroupedReportsAsync());

        [HttpGet("reports")]
        public Task<IActionResult> GetAllReports([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? search = null, [FromQuery] string? type = null, [FromQuery] string? status = null)
            => SafeAction<ModeratorReportListResponse>(async () => await _moderatorService.GetAllReportsAsync(page, pageSize, search, type, status));

        [HttpGet("recipes/{id}/reports")]
        public Task<IActionResult> GetRecipeReports(int id)
            => SafeAction<List<ReportResponse>>(async () => await _moderatorService.GetRecipeReportsAsync(id));

        [HttpPost("reports/{id}/start")]
        public Task<IActionResult> StartReview(int id)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.StartReviewReportAsync(id, moderatorId);
            });
        }

        [HttpPost("reports/{id}/resolve")]
        public Task<IActionResult> ResolveReport(int id, [FromBody] ResolveReportRequest request)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.ResolveReportAsync(id, moderatorId, request.IsValid, request.Reason);
            });
        }

        // --------------------------
        //  COMMENTS
        // --------------------------
        [HttpDelete("comments/{id}")]
        public Task<IActionResult> DeleteComment(int id)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.DeleteCommentAsync(id, moderatorId);
            });
        }

        // --------------------------
        //  NOTIFICATIONS
        // --------------------------
        [HttpPost("notify")]
        public Task<IActionResult> SendNotification([FromBody] SendNotificationRequest request)
        {
            return SafeAction<object>(async () =>
            {
                var moderatorId = GetCurrentUserId();
                return await _moderatorService.SendNotificationAsync(request.UserId, moderatorId, request.Message);
            });
        }

        // --------------------------
        //  STATISTICS
        // --------------------------
        [HttpGet("reports/statistics")]
        public Task<IActionResult> GetReportStatistics()
            => SafeAction<ReportStatisticsResponse>(async () => await _moderatorService.GetReportStatisticsAsync());

        [HttpGet("dashboard/statistics")]
        public Task<IActionResult> GetDashboardStatistics([FromQuery] string? dateFilter = "today", [FromQuery] string view = "personal")
        {
            return SafeAction<ModeratorDashboardResponse>(async () =>
            {
                int? moderatorId = null;
                if (view == "personal")
                {
                    moderatorId = GetCurrentUserId();
                }
                return await _moderatorService.GetDashboardStatisticsAsync(dateFilter, moderatorId);
            });
        }
    }

    public class ResolveReportRequest
    {
        public bool IsValid { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    public class SendNotificationRequest
    {
        public int UserId { get; set; }
        public string Message { get; set; } = string.Empty;
    }
}
