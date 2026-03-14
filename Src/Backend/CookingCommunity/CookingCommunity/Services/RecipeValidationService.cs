using CookingCommunity.Data;
using CookingCommunity.Exceptions;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class RecipeValidationService : IRecipeValidationService
    {
        private readonly CookingCommunityContext _context;
        private readonly ILogger<RecipeValidationService> _logger;

        public RecipeValidationService(CookingCommunityContext context, ILogger<RecipeValidationService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task ValidateCountryAsync(int? countryId)
        {
            if (countryId.HasValue)
            {
                var countryExists = await _context.Countries
                    .AnyAsync(c => c.Id == countryId.Value);

                if (!countryExists)
                {
                    _logger.LogWarning("CountryId {CountryId} does not exist in database", countryId.Value);
                    throw new AppException(ErrorCode.BAD_REQUEST, $"Country with ID {countryId.Value} does not exist");
                }
            }
        }

        public async Task<List<Category>> ValidateAndGetCategoriesAsync(List<int> categoryIds)
        {
            if (categoryIds == null || !categoryIds.Any())
                return new List<Category>();

            var categories = await _context.Categories
                .Where(c => categoryIds.Contains(c.Id))
                .ToListAsync();

            if (categories.Count != categoryIds.Count)
            {
                var missingIds = categoryIds.Except(categories.Select(c => c.Id)).ToList();
                _logger.LogWarning("Categories not found: {MissingIds}", string.Join(", ", missingIds));
                throw new AppException(ErrorCode.BAD_REQUEST, $"Some categories do not exist");
            }

            return categories;
        }

        public void ValidateOwnership(Recipe recipe, int userId)
        {
            if (recipe.AuthorId != userId)
            {
                throw new AppException(ErrorCode.FORBIDDEN, "You don't have permission to perform this action on this recipe");
            }
        }

        public void ValidateStatus(Recipe recipe, string requiredStatus, string operation)
        {
            if (recipe.Status != requiredStatus)
            {
                throw new AppException(ErrorCode.BAD_REQUEST, $"Only {requiredStatus} recipes can be {operation}");
            }
        }

        public void ValidateStatus(Recipe recipe, string requiredStatus1, string requiredStatus2, string operation)
        {
            if (recipe.Status != requiredStatus1 && recipe.Status != requiredStatus2)
            {
                throw new AppException(ErrorCode.BAD_REQUEST, $"Only {requiredStatus1} or {requiredStatus2} recipes can be {operation}");
            }
        }
    }
}
