namespace CookingCommunity.DTO.Response
{
    public class TopRecipeDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public int ViewCount { get; set; }
        public int LikeCount { get; set; }
        public int ReportCount { get; set; }
        public string AuthorUsername { get; set; } = string.Empty;
    }
}
