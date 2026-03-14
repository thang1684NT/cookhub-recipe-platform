namespace CookingCommunity.DTO.Response
{
    public class ReportItemResponse
    {
        public int Id { get; set; }
        public string ReporterUsername { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public string? DescriptionTemp { get; set; } 
        public string Status { get; set; } = string.Empty;
        public string? HandledByUsername { get; set; }
        public string? HandledReason { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
