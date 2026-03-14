namespace CookingCommunity.DTO.Response
{
    public class UserReportHistoryDto
    {
        public int Id { get; set; }
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public string? TargetTitle { get; set; }
        public string? TargetUsername { get; set; }
        public int? RecipeId { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string Status { get; set; } = "PENDING";
        public DateTime CreatedAt { get; set; }
        public DateTime? HandledAt { get; set; }
        public string? HandledByUsername { get; set; }
        public string? HandledReason { get; set; }
    }

    public class PagedUserReportHistoryDto
    {
        public List<UserReportHistoryDto> Reports { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}
