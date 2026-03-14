using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface IRecipeMappingService
    {
        Task<RecipeResponseDto> MapToResponseDtoAsync(Recipe recipe);
        Task<RecipeResponseDto> MapToResponseDtoAsync(int recipeId);
        RecipeSummaryDto MapToSummaryDto(Recipe recipe);
        List<RecipeSummaryDto> MapToSummaryDtoList(IEnumerable<Recipe> recipes);
    }
}
