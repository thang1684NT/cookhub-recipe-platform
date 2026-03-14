using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IGroqService
    {
        Task<string> GenerateTextAsync(string prompt, string? model = null, int? maxTokens = null);
        Task<bool> TestConnectionAsync();
        string GetApiKey();

        Task<NutritionAnalysisResponse> AnalyzeRecipeWithStandardResponseAsync(string title, string ingredients, string instructions);
        
        Task<List<RecipeResponseDto>> FilterAndRankRecipesAsync(string query, List<RecipeResponseDto> candidates);
    }
}
