namespace CookingCommunity.DTO.Response
{
    public class ModeratorReportListResponse
    {
        public List<ModeratorReportItem> Reports { get; set; } = new();
        public int Total { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
    }

    public class ModeratorReportItem
    {
        public int Id { get; set; }
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public int? RecipeId { get; set; }
        public string? TargetName { get; set; }
        public string? ReporterUsername { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string? DescriptionTemp { get; set; }
        public string Status { get; set; } = "PENDING";
        public DateTime CreatedAt { get; set; }
    }
}

