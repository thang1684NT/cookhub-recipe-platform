namespace CookingCommunity.DTO.Response
{
    public class ModeratorDashboardResponse
    {
        public int TotalReports { get; set; }
        public int ApprovedRecipes { get; set; }
        public int PendingRecipes { get; set; }
        public int RejectedRecipes { get; set; }
        
        // Chart data
        public List<DailyReportData> DailyReports { get; set; } = new();
        public List<RecipeStatusData> RecipeStatusDistribution { get; set; } = new();
        public List<ReportTypeData> ReportTypeDistribution { get; set; } = new();
        
        // Top lists
        public List<TopViolatorData> TopViolators { get; set; } = new();
        public List<TopTrustScoreData> TopTrustScores { get; set; } = new();
    }

    public class DailyReportData
    {
        public string Date { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class RecipeStatusData
    {
        public string Status { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class ReportTypeData
    {
        public string Type { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class TopViolatorData
    {
        public string Username { get; set; } = string.Empty;
        public int ViolationCount { get; set; }
    }

    public class TopTrustScoreData
    {
        public string Username { get; set; } = string.Empty;
        public int TrustScore { get; set; }
    }
}

