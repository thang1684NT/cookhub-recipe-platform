namespace CookingCommunity.DTO.Response
{
    public class RecipeDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ThumbnailUrl { get; set; }
        public int AuthorId { get; set; }
        public string? AuthorName { get; set; }
        public string? AuthorUsername { get; set; }
        public int? CountryId { get; set; }
        public string? CountryName { get; set; }
        public int? CookingTime { get; set; }
        public int? ServingSize { get; set; }
        public string? Difficulty { get; set; }
        public string? Status { get; set; }
        public DateTime? CreatedAt { get; set; }
        public double? AverageRating { get; set; }
        public int LikesCount { get; set; }
        public int CommentsCount { get; set; }
        public bool IsFavorited { get; set; }
        public List<string> Categories { get; set; } = new();
        public List<string> Tags { get; set; } = new();
    }
}

