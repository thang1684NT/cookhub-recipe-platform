using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/admin")]
    [ApiController]
    [Authorize(Policy = "AdminOrModerator")]
    public class AdminController : ApiBaseController<AdminController>
    {
        private readonly IAdminRecipeService _adminRecipeService;
        private readonly IModeratorService _moderatorService;

        public AdminController(
            ILogger<AdminController> logger, 
            IAdminRecipeService adminRecipeService,
            IModeratorService moderatorService) : base(logger)
        {
            _adminRecipeService = adminRecipeService;
            _moderatorService = moderatorService;
        }

        protected int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                throw new UnauthorizedAccessException("Invalid user token");
            return userId;
        }

        // ========== RECIPES ==========

        [HttpGet("recipes")]
        public Task<IActionResult> GetRecipes([FromQuery] int page = 1, [FromQuery] int pageSize = 10, 
            [FromQuery] string? search = null, [FromQuery] string? status = null)
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.GetRecipesAsync(search, status, page, pageSize);
            });
        }

        [HttpGet("recipes/{id}")]
        public Task<IActionResult> GetRecipeDetail(int id)
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.GetRecipeDetailAsync(id);
            });
        }

        [HttpPost("recipes/{id}/approve")]
        public Task<IActionResult> ApproveRecipe(int id)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.ApproveRecipeAsync(id, adminId);
            });
        }

        [HttpPost("recipes/{id}/reject")]
        public Task<IActionResult> RejectRecipe(int id, [FromBody] CreateApproveRejectRequest request)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.RejectRecipeAsync(id, adminId, request);
            });
        }

        [HttpPost("recipes/{id}/hide")]
        public Task<IActionResult> HideRecipe(int id, [FromBody] CreateApproveRejectRequest request)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.HideRecipeAsync(id, adminId, request.Reason ?? "");
            });
        }

        [HttpDelete("recipes/{id}")]
        public Task<IActionResult> DeleteRecipe(int id)
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.DeleteRecipeAsync(id);
            });
        }

        [HttpGet("recipes/{id}/history")]
        public Task<IActionResult> GetRecipeHistory(int id)
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.GetRecipeHistoryAsync(id);
            });
        }

        [HttpGet("recipes/{id}/reports")]
        public Task<IActionResult> GetRecipeReports(int id)
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.GetRecipeReportsAsync(id);
            });
        }

        [HttpGet("recipes/reports/pending")]
        public Task<IActionResult> GetPendingReports()
        {
            return SafeAction(async () =>
            {
                return await _adminRecipeService.GetGroupedReportsAsync();
            });
        }

        [HttpPost("recipes/reports/{reportId}/start-review")]
        public Task<IActionResult> StartReviewReport(int reportId)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.StartReviewReportAsync(reportId, adminId);
            });
        }

        [HttpPost("recipes/reports/{reportId}/resolve")]
        public Task<IActionResult> ResolveReport(int reportId, [FromBody] CreateApproveRejectRequest request)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.ResolveReportAsync(reportId, adminId, true, request.Reason ?? "");
            });
        }

        [HttpPost("recipes/reports/{reportId}/reject")]
        public Task<IActionResult> RejectReport(int reportId, [FromBody] CreateApproveRejectRequest request)
        {
            return SafeAction(async () =>
            {
                var adminId = GetCurrentUserId();
                return await _adminRecipeService.RejectReportAsync(reportId, adminId, request.Reason ?? "");
            });
        }
    }
}
