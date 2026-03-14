namespace CookingCommunity.DTO.Response
{
    public class AdminStatsOverviewDto
    {
        public int TotalUsers { get; set; }
        public int TotalApprovedRecipes { get; set; }
        public int TotalPendingRecipes { get; set; }
        public int TotalFavorites { get; set; }
        public int PendingReports { get; set; }

        public string FavoritesGrowthPercentage { get; set; } = "+0%";
    }
}