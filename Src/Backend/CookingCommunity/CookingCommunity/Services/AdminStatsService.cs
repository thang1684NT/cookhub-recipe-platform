using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class AdminStatsService : IAdminStatsService
    {
        private readonly IAdminStatsRepository _repo;
        private readonly CookingCommunityContext _context;
        public AdminStatsService(IAdminStatsRepository repo, CookingCommunityContext context)
        {
            _repo = repo;
            _context = context;
        }
        public Task<KPIStatsResponseDto> GetKPIStatsAsync() => _repo.GetKPIStatsAsync();

        public async Task<UserGrowthResponseDto> GetUserGrowthAsync(int months)
            => new() { Data = await _repo.GetUserGrowthAsync(months) };

        public async Task<RecipeGrowthResponseDto> GetRecipeGrowthAsync(int months)
            => new() { Data = await _repo.GetRecipeGrowthAsync(months) };


        public async Task<CategoryDistributionResponseDto> GetCategoryDistributionAsync()
            => new() { Data = await _repo.GetCategoryDistributionAsync() };

        // Các hàm khác giữ nguyên
        public Task<List<TopChefDto>> GetTopChefsAsync(int limit) => _repo.GetTopChefsAsync(limit);
        public Task<List<TopReportedUserDto>> GetTopReportedUsersAsync(int limit) => _repo.GetTopReportedUsersAsync(limit);
        public Task<List<TopRecipeDto>> GetTopRecipesAsync(int limit) => _repo.GetTopRecipesAsync(limit);
        public Task<List<LatestUserDto>> GetLatestUsersAsync(int limit) => _repo.GetLatestUsersAsync(limit);
        public Task<List<LatestRecipeDto>> GetLatestRecipesAsync(int limit) => _repo.GetLatestRecipesAsync(limit);
        public Task<List<AdminAlertDto>> GetSystemAlertsAsync() => _repo.GetSystemAlertsAsync();

        // Hàm cũ


        // AdminStatsService.cs

        public async Task<AdminStatsOverviewDto> GetOverviewAsync()
        {
            var overview = await _repo.GetOverviewAsync();

            var now = DateTime.Now;
            var startThisMonth = new DateTime(now.Year, now.Month, 1);
            var startLastMonth = startThisMonth.AddMonths(-1);

            // CÁCH DUY NHẤT CHẠY ỔN KHI CreatedAt là DateTime? MÀ KHÔNG SỬA MODEL
            var favThisMonth = await _context.Favorites
                .CountAsync(f => f.CreatedAt >= startThisMonth);

            var favLastMonth = await _context.Favorites
                .CountAsync(f => f.CreatedAt >= startLastMonth && f.CreatedAt < startThisMonth);

            string growth = "+0%";
            if (favLastMonth > 0)
            {
                double percent = (double)(favThisMonth - favLastMonth) / favLastMonth * 100;
                growth = percent > 0 ? $"+{percent:F0}%" : $"{percent:F0}%";
            }
            else if (favThisMonth > 0)
            {
                growth = "+100%";
            }

            overview.FavoritesGrowthPercentage = growth;

            return overview;
        }
        public Task<List<GrowthStatsItemDto>> GetGrowthStatsAsync(int days) => _repo.GetGrowthStatsAsync(days);


        public async Task<CustomRangeStatsResponseDto> GetCustomRangeStatsAsync(DateTime from, DateTime to)
        {
            return await _repo.GetCustomRangeStatsAsync(from, to);
        }

        public async Task<List<ReportStatsItemDto>> GetReportStatsByRangeAsync(DateTime from, DateTime to)
    => await _repo.GetReportStatsByRangeAsync(from, to);

    }
}