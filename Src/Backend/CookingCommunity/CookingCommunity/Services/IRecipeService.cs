using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IRecipeService
    {
        Task<RecipeResponseDto> CreateRecipeAsync(CreateRecipeRequestDto request, int userId);
        Task<RecipeResponseDto> UpdateRecipeAsync(int recipeId, UpdateRecipeRequestDto request, int userId);
        Task<bool> DeleteRecipeAsync(int recipeId, int userId);
        Task<RecipeResponseDto> GetRecipeByIdAsync(int recipeId, int? userId = null);
        Task<RecipeListResponseDto> GetMyRecipesAsync(int userId, string? status = null, int pageNumber = 1, int pageSize = 10, int? viewerId = null);
        Task<RecipeResponseDto> SubmitRecipeForApprovalAsync(int recipeId, int userId);
        Task<RecipeListResponseDto> GetRecipesAsync(string? search = null, int? countryId = null, string? difficulty = null, int? categoryId = null, int? tagId = null, string? sortBy = null, int page = 1, int pageSize = 10, int? userId = null);
        Task<List<RecipeSummaryDto>> GetTopRecipesAsync(string? sortBy = null, int limit = 10, int? viewerId = null);
        Task HideRecipeAsync(int recipeId, int userId);
        Task UnhideRecipeAsync(int recipeId, int userId);
    }
}
