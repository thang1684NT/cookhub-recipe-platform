namespace CookingCommunity.DTO.Response
{
    public class ReportResponse
    {
        public int Id { get; set; }
        public string ReporterUsername { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public string? DescriptionTemp { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? HandledByUsername { get; set; } // ← THÊM
        public DateTime CreatedAt { get; set; }

        public int TargetId { get; set; }
        public string TargetName { get; set; } = string.Empty;

        public DateTime? HandledAt { get; set; }
        public string? AuthorUsername { get; set; }


        public string TargetType { get; set; } = string.Empty; // ← THÊM DÒNG NÀY

    }
}
