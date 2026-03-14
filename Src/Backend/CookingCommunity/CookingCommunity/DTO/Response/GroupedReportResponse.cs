namespace CookingCommunity.DTO.Response
{
    public class GroupedReportResponse
    {
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public string TargetName { get; set; } = string.Empty;
        public string? AuthorUsername { get; set; }
        public int ReportCount { get; set; }
        public DateTime LastReportedAt { get; set; }
        public string Status { get; set; } = "PENDING";
    }
}
