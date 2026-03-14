namespace CookingCommunity.DTO.Response
{
    public class RatingSummaryResponseDto
    {
        public double AverageScore { get; set; }
        public int TotalRatings { get; set; }
        public Dictionary<int, int> StarDistribution { get; set; } = new();
    }
}
