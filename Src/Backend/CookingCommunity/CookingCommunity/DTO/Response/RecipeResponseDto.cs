namespace CookingCommunity.DTO.Response
{
    public class RecipeResponseDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ThumbnailUrl { get; set; }
        public int AuthorId { get; set; }
        public string? AuthorName { get; set; }
        public int? CountryId { get; set; }
        public string? CountryName { get; set; }
        public int? CookingTime { get; set; }
        public int? ServingSize { get; set; }
        public string? Difficulty { get; set; }
        public string Status { get; set; } = "DRAFT";
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }

        // Related data
        public List<CategoryDto>? Categories { get; set; }
        public List<TagDto>? Tags { get; set; }
        public List<IngredientResponseDto>? Ingredients { get; set; }
        public List<StepResponseDto>? Steps { get; set; }
        public List<ImageResponseDto>? Images { get; set; }
        public List<VideoResponseDto>? Videos { get; set; }
    }



    public class TagDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class IngredientResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Quantity { get; set; }
        public string? Unit { get; set; }
        public int? DisplayOrder { get; set; }
    }

    public class StepResponseDto
    {
        public int Id { get; set; }
        public int StepNumber { get; set; }
        public string? Title { get; set; }
        public string? Description { get; set; }
        public int? EstimatedTime { get; set; }
        public List<StepImageResponseDto>? Images { get; set; }
    }

    public class StepImageResponseDto
    {
        public int Id { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? Caption { get; set; }
        public int? DisplayOrder { get; set; }
    }

    public class ImageResponseDto
    {
        public int Id { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public bool IsCover { get; set; }
        public int? DisplayOrder { get; set; }
    }

    public class VideoResponseDto
    {
        public int Id { get; set; }
        public string VideoUrl { get; set; } = string.Empty;
        public string? Description { get; set; }
    }
}


