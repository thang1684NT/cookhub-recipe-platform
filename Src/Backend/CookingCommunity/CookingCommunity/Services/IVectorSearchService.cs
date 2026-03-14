using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IVectorSearchService
    {
        Task<bool> SyncAllRecipesAsync();
        Task<bool> SyncRecipeAsync(int recipeId);
        Task<List<int>> SearchSimilarRecipesAsync(string query, int limit = 10);
        Task<RecipeListResponseDto> SmartSearchRecipesAsync(string query, int? userId = null);
    }
}
