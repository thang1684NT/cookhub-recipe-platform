using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/reports")]
    [ApiController]
    [Authorize]
    public class ReportController : ApiBaseController<ReportController>
    {
        private readonly IReportService _reportService;
        private readonly IUserReportService _userReportService;
        private readonly IHttpContextAccessor _httpContext;

        public ReportController(
            ILogger<ReportController> logger,
            IReportService reportService,
            IUserReportService userReportService,
            IHttpContextAccessor httpContext) : base(logger)
        {
            _reportService = reportService;
            _userReportService = userReportService;
            _httpContext = httpContext;
        }

        private int CurrentUserId => int.Parse(_httpContext.HttpContext!.User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

        [HttpPost]
        public Task<IActionResult> CreateReport([FromBody] CreateReportRequest request)
            => SafeAction<ReportResponse>(async () =>
            {
                var result = await _userReportService.CreateReportAsync(request, CurrentUserId);
                return ApiResponse<ReportResponse>.Success(result);
            });

        [HttpGet("pending")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetPendingReports()
            => SafeAction(async () => await _reportService.GetPendingReportsAsync());

        [HttpGet("grouped")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetGroupedReports()
            => SafeAction(async () => await _reportService.GetGroupedReportsAsync());

        [HttpGet("processed")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetProcessedReports(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] string? action = null)
            => SafeAction(async () => await _reportService.GetProcessedReportsAsync(page, pageSize, search, fromDate, toDate, action));

        [HttpGet("{recipeId}/reports")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> GetRecipeReports(int recipeId)
            => SafeAction(async () => await _reportService.GetRecipeReportsAsync(recipeId));

        [HttpPost("{reportId}/resolve")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> ResolveReport(int reportId, [FromBody] CreateApproveRejectRequest request)
            => SafeAction(async () => await _reportService.ResolveReportAsync(reportId, CurrentUserId, true, request.Reason));

        [HttpPost("{reportId}/reject")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> RejectReport(int reportId, [FromBody] CreateApproveRejectRequest request)
            => SafeAction(async () => await _reportService.RejectReportAsync(reportId, CurrentUserId, request.Reason));

        [HttpPost("{reportId}/start-review")]
        [Authorize(Policy = "AdminOrModerator")]
        public Task<IActionResult> StartReviewReport(int reportId)
            => SafeAction(async () => await _reportService.StartReviewReportAsync(reportId, CurrentUserId));


        [HttpGet("target/{targetId}")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetReportsByTarget(
     int targetId,
     [FromQuery] string targetType)
        {
            if (string.IsNullOrEmpty(targetType))
                return BadRequest("targetType is required");

            var result = await _reportService.GetReportsByTargetDetailAsync(targetId, targetType);
            return Ok(result);
        }

        [HttpGet("grouped-pending")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetGroupedPendingReports()
        {
            var result = await _reportService.GetGroupedPendingReportsAsync();
            return Ok(result);
        }



    }
}