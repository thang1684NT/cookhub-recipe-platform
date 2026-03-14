namespace CookingCommunity.DTO.Response
{
    public class TopChefDto
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Level { get; set; } = "NEW";
        public int TrustScore { get; set; }
        public int RecipeCount { get; set; }
        public int FavoriteCount { get; set; }
    }
}