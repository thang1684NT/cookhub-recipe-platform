namespace CookingCommunity.DTO.Response
{
    public class KPIStatsResponseDto
    {
        public int TotalUsers { get; set; }
        public int ActiveUsers { get; set; }
        public int BannedUsers { get; set; }
        public int NewUsersToday { get; set; }

        public int TotalRecipes { get; set; }
        public int ApprovedRecipes { get; set; }
        public int PendingRecipes { get; set; }
        public int RejectedRecipes { get; set; }
        public int HiddenRecipes { get; set; }

        public int TotalReports { get; set; }
        public int PendingReports { get; set; }
        public int ResolvedReports { get; set; }
        public int RejectedReports { get; set; }

        public int TotalComments { get; set; }
        public int NewRecipesToday { get; set; }
        public int NewReportsToday { get; set; }
    }
}