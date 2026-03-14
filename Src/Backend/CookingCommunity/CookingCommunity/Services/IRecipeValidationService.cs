using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface IRecipeValidationService
    {
        Task ValidateCountryAsync(int? countryId);
        Task<List<Category>> ValidateAndGetCategoriesAsync(List<int> categoryIds);
        void ValidateOwnership(Recipe recipe, int userId);
        void ValidateStatus(Recipe recipe, string requiredStatus, string operation);
        void ValidateStatus(Recipe recipe, string requiredStatus1, string requiredStatus2, string operation);
    }
}
