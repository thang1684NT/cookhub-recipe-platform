using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/activities")]
    [ApiController]
    public class UserActivityController : ApiBaseController<UserActivityController>
    {
        private readonly IUserActivityService _userActivityService;

        public UserActivityController(
            ILogger<UserActivityController> logger,
            IUserActivityService userActivityService
        ) : base(logger)
        {
            _userActivityService = userActivityService;
        }


        [Authorize]
        [HttpGet("me")]
        public Task<IActionResult> GetMyActivities(
     [FromQuery] int page = 1,
     [FromQuery] int pageSize = 20,
     [FromQuery] string? targetType = null,           // mới
     [FromQuery] DateTime? fromDate = null,           // mới (UTC)
     [FromQuery] DateTime? toDate = null)             // mới (UTC)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                var result = await _userActivityService.GetUserActivitiesAsync(
                    userId: userId,
                    page: page,
                    pageSize: pageSize,
                    targetType: targetType,
                    fromDate: fromDate,
                    toDate: toDate);

                return ApiResponse<PagedUserActivitiesResponseDto>.Success(
                    result,
                    "Lấy danh sách hoạt động thành công");
            });
        }

    }
}
