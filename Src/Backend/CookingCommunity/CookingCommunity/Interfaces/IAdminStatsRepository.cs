using CookingCommunity.DTO.Response;

namespace CookingCommunity.Interfaces
{
    public interface IAdminStatsRepository
    {
        Task<AdminStatsOverviewDto> GetOverviewAsync();
        Task<List<GrowthStatsItemDto>> GetGrowthStatsAsync(int days);
        Task<List<TopChefDto>> GetTopChefsAsync(int limit);



        Task<KPIStatsResponseDto> GetKPIStatsAsync();
        Task<List<UserGrowthItemDto>> GetUserGrowthAsync(int months);
        Task<List<UserGrowthItemDto>> GetRecipeGrowthAsync(int months);
        Task<List<CategoryDistributionItemDto>> GetCategoryDistributionAsync();
        Task<List<TopReportedUserDto>> GetTopReportedUsersAsync(int limit);
        Task<List<TopRecipeDto>> GetTopRecipesAsync(int limit);
        Task<List<LatestUserDto>> GetLatestUsersAsync(int limit);
        Task<List<LatestRecipeDto>> GetLatestRecipesAsync(int limit);
        Task<List<AdminAlertDto>> GetSystemAlertsAsync();


        Task<CustomRangeStatsResponseDto> GetCustomRangeStatsAsync(DateTime from, DateTime to);
        Task<List<ReportStatsItemDto>> GetReportStatsByRangeAsync(DateTime from, DateTime to);
    }
}