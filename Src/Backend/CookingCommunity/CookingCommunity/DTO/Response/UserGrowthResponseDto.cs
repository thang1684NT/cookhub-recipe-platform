namespace CookingCommunity.DTO.Response
{
    public class UserGrowthItemDto
    {
        public string Month { get; set; } = null!; // Ví dụ: "Tháng 11/2025"
        public int Count { get; set; }
    }

    public class UserGrowthResponseDto
    {
        public List<UserGrowthItemDto> Data { get; set; } = new();
    }
}