namespace CookingCommunity.DTO.Response
{
    public class ReportSummaryResponse
    {
        public string TargetType { get; set; } = string.Empty; // USER/RECIPE/COMMENT
        public int TargetId { get; set; }
        public string TargetName { get; set; } = string.Empty; // Tên user/recipe/comment
        public int ReportCount { get; set; }
        public DateTime LastReportedAt { get; set; }
        public string Status { get; set; } = string.Empty; // PENDING/REVIEWING/RESOLVED


        public string AuthorUsername { get; set; } = string.Empty;
    }
}
