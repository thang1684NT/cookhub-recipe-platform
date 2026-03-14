using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/user-reports")]
    [ApiController]
    [Authorize]
    public class UserReportHistoryController : ApiBaseController<UserReportHistoryController>
    {
        private readonly IUserReportHistoryService _service;

        public UserReportHistoryController(
            ILogger<UserReportHistoryController> logger,
            IUserReportHistoryService service) : base(logger)
        {
            _service = service;
        }

        [HttpGet("my-reports")]
        public Task<IActionResult> GetMyReports(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? status = null,
            [FromQuery] string? type = null)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                return await _service.GetMyReportsAsync(userId, page, pageSize, status, type);
            });
        }

       
        [HttpGet("against-me")]
        public Task<IActionResult> GetReportsAgainstMe(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? status = null,
            [FromQuery] string? type = null)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                return await _service.GetReportsAgainstMeAsync(userId, page, pageSize, status,type);
            });
        }

        [HttpGet("{reportId}")]
        public Task<IActionResult> GetReportDetail(int reportId)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                return await _service.GetReportDetailAsync(reportId, userId);
            });
        }


        [HttpDelete("{reportId}")]
        public Task<IActionResult> DeleteMyReport(int reportId)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                return await _service.DeleteMyReportAsync(reportId, userId);
            });
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Invalid user token");
            }
            return userId;
        }
    }
}
