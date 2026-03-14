using Microsoft.AspNetCore.Http;

namespace CookingCommunity.DTO.Request
{
    public class UpdateRecipeRequestDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public int? CountryId { get; set; }
        public int? CookingTime { get; set; }
        public int? ServingSize { get; set; }
        public string? Difficulty { get; set; }

        // Categories và Tags
        public List<int>? CategoryIds { get; set; }
        public List<string>? TagNames { get; set; }

        // Ingredients
        public List<IngredientDto>? Ingredients { get; set; }

        // Steps
        public List<StepDto>? Steps { get; set; }

        // Images và Videos (để thêm mới)
        public List<IFormFile>? NewImages { get; set; }
        public List<IFormFile>? NewVideos { get; set; }
        public IFormFile? NewThumbnail { get; set; }

        // IDs để xóa
        public List<int>? ImageIdsToDelete { get; set; }
        public List<int>? VideoIdsToDelete { get; set; }
    }

    // Reuse IngredientDto và StepDto từ CreateRecipeRequestDto
}


