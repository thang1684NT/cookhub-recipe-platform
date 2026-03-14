using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/admin/stats")]
    [ApiController]
    [Authorize(Policy = "AdminOrModerator")]
    public class AdminStatsController : ApiBaseController<AdminStatsController>
    {
        private readonly IAdminStatsService _statsService;
        private readonly INotificationService _notificationService;
        public AdminStatsController(
            ILogger<AdminStatsController> logger,
            IAdminStatsService statsService,
            INotificationService notificationService) : base(logger)
        {
            _statsService = statsService;
            _notificationService = notificationService;
        }

        [HttpGet("overview")]
        public Task<IActionResult> GetOverview()
     => SafeAction(async () =>
         ApiResponse<AdminStatsOverviewDto>.Success(await _statsService.GetOverviewAsync()));

        [HttpGet("growth")]
        public Task<IActionResult> GetGrowthStats([FromQuery] int days = 7)
      => SafeAction(async () =>
          ApiResponse<GrowthStatsResponseDto>.Success(
              new GrowthStatsResponseDto { Data = await _statsService.GetGrowthStatsAsync(days) }
          ));

        //[HttpGet("top-chefs")]
        //public Task<IActionResult> GetTopChefs([FromQuery] int limit = 5)
        //    => SafeAction(async () =>
        //        ApiResponse<List<TopChefDto>>.Success(await _statsService.GetTopChefsAsync(limit)));


        // 1. KPI Tổng quan
        [HttpGet("kpi")]
        public Task<IActionResult> GetKPI()
            => SafeAction(async () => ApiResponse<KPIStatsResponseDto>.Success(await _statsService.GetKPIStatsAsync()));

        // 2. Tăng trưởng người dùng (12 tháng)
        [HttpGet("user-growth")]
        public Task<IActionResult> GetUserGrowth([FromQuery] int months = 12)
            => SafeAction(async () => ApiResponse<UserGrowthResponseDto>.Success(await _statsService.GetUserGrowthAsync(months)));

        // 3. Tăng trưởng công thức
        [HttpGet("recipe-growth")]
        public Task<IActionResult> GetRecipeGrowth([FromQuery] int months = 12)
            => SafeAction(async () => ApiResponse<RecipeGrowthResponseDto>.Success(await _statsService.GetRecipeGrowthAsync(months)));

        // 4. Báo cáo theo tháng (pending/resolved/rejected)
        [HttpGet("report-stats")]
        public Task<IActionResult> GetReportStats(
      [FromQuery] DateTime? from,
      [FromQuery] DateTime? to)
      => SafeAction(async () =>
      {
          var fromDate = from ?? DateTime.Today.AddMonths(-11); // mặc định 12 tháng gần nhất
          var toDate = (to ?? DateTime.Today).AddDays(1).AddTicks(-1);

          var stats = await _statsService.GetReportStatsByRangeAsync(fromDate, toDate);
          return ApiResponse<List<ReportStatsItemDto>>.Success(stats);
      });
        // 5. Phân bố danh mục
        [HttpGet("category-distribution")]
        public Task<IActionResult> GetCategoryDistribution()
            => SafeAction(async () => ApiResponse<CategoryDistributionResponseDto>.Success(await _statsService.GetCategoryDistributionAsync()));

        // 6. Top người dùng tích cực (giữ nguyên bạn đã có)
        [HttpGet("top-users")]
        public Task<IActionResult> GetTopChefs([FromQuery] int limit = 10)
            => SafeAction(async () => ApiResponse<List<TopChefDto>>.Success(await _statsService.GetTopChefsAsync(limit)));

        // 7. Top người bị báo cáo nhiều nhất
        [HttpGet("top-reported-users")]
        public Task<IActionResult> GetTopReportedUsers([FromQuery] int limit = 10)
            => SafeAction(async () => ApiResponse<List<TopReportedUserDto>>.Success(await _statsService.GetTopReportedUsersAsync(limit)));

        // 8. Top công thức hot
        [HttpGet("top-recipes")]
        public Task<IActionResult> GetTopRecipes([FromQuery] int limit = 10)
            => SafeAction(async () => ApiResponse<List<TopRecipeDto>>.Success(await _statsService.GetTopRecipesAsync(limit)));

        // 9. Người dùng mới nhất
        [HttpGet("latest-users")]
        public Task<IActionResult> GetLatestUsers([FromQuery] int limit = 10)
            => SafeAction(async () => ApiResponse<List<LatestUserDto>>.Success(await _statsService.GetLatestUsersAsync(limit)));

        // 10. Công thức mới nhất
        [HttpGet("latest-recipes")]
        public Task<IActionResult> GetLatestRecipes([FromQuery] int limit = 10)
            => SafeAction(async () => ApiResponse<List<LatestRecipeDto>>.Success(await _statsService.GetLatestRecipesAsync(limit)));

        // 11. Cảnh báo hệ thống
        // THAY TOÀN BỘ HÀM NÀY TRONG AdminStatsController.cs
        [HttpGet("alerts")]
        public Task<IActionResult> GetAlerts()
            => SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var alerts = await _notificationService.GetAdminSystemAlertsAsync(userId); // DÙNG HÀM MỚI CÓ IsRead
                return ApiResponse<List<AdminAlertDto>>.Success(alerts);
            });


        [HttpPost("alerts/mark-as-read")]
        public async Task<IActionResult> MarkAdminAlertsAsRead()
    => await SafeAction(async () =>
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
        await _notificationService.MarkAllAsReadAsync(userId);
        return ApiResponse<object>.Success(null, "Đã đánh dấu tất cả cảnh báo là đã đọc");
    });


        [HttpDelete("alerts/clear")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> ClearAdminAlerts()
    => await SafeAction(async () =>
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
        var success = await _notificationService.DeleteAdminAlertsAsync(userId);

        return ApiResponse<object>.Success(null, "Đã xóa sạch tất cả cảnh báo hệ thống!");
    });


        [HttpGet("custom-range")]
        public Task<IActionResult> GetStatsByCustomRange(
           [FromQuery] DateTime? from,
           [FromQuery] DateTime? to)
           => SafeAction(async () =>
           {
               var fromDate = from ?? DateTime.Today.AddDays(-30);
               var toDate = (to ?? DateTime.Today).AddDays(1).AddTicks(-1); // đến cuối ngày

               var stats = await _statsService.GetCustomRangeStatsAsync(fromDate, toDate);
               return ApiResponse<CustomRangeStatsResponseDto>.Success(stats);
           });


    

}
}