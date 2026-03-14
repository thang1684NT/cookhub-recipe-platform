namespace CookingCommunity.DTO.Response
{
    public class GrowthStatsItemDto
    {
        public string Date { get; set; } = null!;  
        public int NewUsers { get; set; }
        public int NewRecipes { get; set; }
    }

    public class GrowthStatsResponseDto
    {
        public List<GrowthStatsItemDto> Data { get; set; } = new();
    }
}