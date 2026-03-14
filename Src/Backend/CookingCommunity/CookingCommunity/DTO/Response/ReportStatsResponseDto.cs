namespace CookingCommunity.DTO.Response
{
    public class ReportStatsItemDto
    {
        public string Month { get; set; } = null!;
        public int Pending { get; set; }
        public int Resolved { get; set; }
        public int Rejected { get; set; }
        public int Reviewing { get; set; }   
    }

    public class ReportStatsResponseDto
    {
        public List<ReportStatsItemDto> Data { get; set; } = new();
    }
}