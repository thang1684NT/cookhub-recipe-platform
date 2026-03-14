using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IAdminStatsService
    {
        Task<KPIStatsResponseDto> GetKPIStatsAsync();
        Task<UserGrowthResponseDto> GetUserGrowthAsync(int months);
        Task<RecipeGrowthResponseDto> GetRecipeGrowthAsync(int months);
        Task<CategoryDistributionResponseDto> GetCategoryDistributionAsync();
        Task<List<TopChefDto>> GetTopChefsAsync(int limit);
        Task<List<TopReportedUserDto>> GetTopReportedUsersAsync(int limit);
        Task<List<TopRecipeDto>> GetTopRecipesAsync(int limit);
        Task<List<LatestUserDto>> GetLatestUsersAsync(int limit);
        Task<List<LatestRecipeDto>> GetLatestRecipesAsync(int limit);
        Task<List<AdminAlertDto>> GetSystemAlertsAsync();

        Task<AdminStatsOverviewDto> GetOverviewAsync();
        Task<List<GrowthStatsItemDto>> GetGrowthStatsAsync(int days);

        Task<CustomRangeStatsResponseDto> GetCustomRangeStatsAsync(DateTime from, DateTime to);

        Task<List<ReportStatsItemDto>> GetReportStatsByRangeAsync(DateTime from, DateTime to);
    }
}