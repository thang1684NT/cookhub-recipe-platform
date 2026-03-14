namespace CookingCommunity.DTO.Response
{
    public class LatestRecipeDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string AuthorUsername { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string Status { get; set; } = "PENDING";
    }
}
