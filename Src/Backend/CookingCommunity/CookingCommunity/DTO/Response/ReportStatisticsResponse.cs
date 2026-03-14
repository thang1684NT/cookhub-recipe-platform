namespace CookingCommunity.DTO.Response
{
    public class ReportStatisticsResponse
    {
        public int Pending { get; set; }
        public int Reviewing { get; set; }
        public int Resolved { get; set; }
        public int Rejected { get; set; }
        public int Total => Pending + Reviewing + Resolved + Rejected;
    }
}
