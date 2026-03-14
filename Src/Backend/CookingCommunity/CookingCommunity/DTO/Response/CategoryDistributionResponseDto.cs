namespace CookingCommunity.DTO.Response
{
    public class CategoryDistributionItemDto
    {
        public string Name { get; set; } = null!;
        public int Count { get; set; }
    }

    public class CategoryDistributionResponseDto
    {
        public List<CategoryDistributionItemDto> Data { get; set; } = new();
    }
}