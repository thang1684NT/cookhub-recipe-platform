namespace CookingCommunity.DTO.Response
{
    public class RecipeListResponseDto
    {
        public List<RecipeSummaryDto> Recipes { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class RecipeSummaryDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ThumbnailUrl { get; set; }
        public int AuthorId { get; set; }
        public string? AuthorName { get; set; }
        public string? CountryName { get; set; }
        public int? CookingTime { get; set; }
        public int? ServingSize { get; set; }
        public string? Difficulty { get; set; }
        public string Status { get; set; } = "DRAFT";
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public string? RejectionReason { get; set; }
        
        // Statistics
        public int FavoriteCount { get; set; }
        public int RatingCount { get; set; }
        public double? AverageRating { get; set; }
        public bool IsFavorited { get; set; }
        public int CommentsCount { get; set; }
        public int CommentCount { get; set; }
        public int ReportCount { get; set; }
        public bool IsHidden { get; set; }
        public List<CategoryDto> Categories { get; set; } = new();
        public int? CategoryId { get; set; }
    }
}
