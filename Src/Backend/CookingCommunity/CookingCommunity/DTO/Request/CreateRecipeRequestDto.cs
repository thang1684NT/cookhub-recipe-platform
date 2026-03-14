using Microsoft.AspNetCore.Http;

namespace CookingCommunity.DTO.Request
{
    public class CreateRecipeRequestDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int? CountryId { get; set; }
        public int? CookingTime { get; set; }
        public int? ServingSize { get; set; }
        public string? Difficulty { get; set; } // EASY, MEDIUM, HARD

        // Categories và Tags
        public List<int>? CategoryIds { get; set; }
        public List<string>? TagNames { get; set; }

        // Ingredients
        public List<IngredientDto>? Ingredients { get; set; }

        // Steps
        public List<StepDto>? Steps { get; set; }

        // Images và Videos
        public List<IFormFile>? Images { get; set; }
        public List<IFormFile>? Videos { get; set; }
        public IFormFile? Thumbnail { get; set; }
    }

    public class IngredientDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Quantity { get; set; }
        public string? Unit { get; set; }
    }

    public class StepDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public int? EstimatedTime { get; set; }
        public List<IFormFile>? StepImages { get; set; }
    }
}


