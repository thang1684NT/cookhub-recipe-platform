using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IRatingRepository
    {
        Task<Rating?> GetUserRatingAsync(int userId, int recipeId);
        Task<Rating> AddOrUpdateRatingAsync(Rating rating);

        Task DeleteRatingAsync(int userId, int recipeId);
        Task<double> GetAverageScoreAsync(int recipeId);
        Task<int> GetTotalRatingsAsync(int recipeId);
        Task<Dictionary<int, int>> GetStarDistributionAsync(int recipeId);
        Task<Recipe?> GetRecipeWithAuthorAsync(int recipeId);
        Task<IEnumerable<Rating>> GetRatingsByRecipeAsync(int recipeId, int page, int pageSize);
    }
}
