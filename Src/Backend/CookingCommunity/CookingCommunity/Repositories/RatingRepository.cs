
using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class RatingRepository : IRatingRepository
    {
        private readonly CookingCommunityContext _context;
        public RatingRepository(CookingCommunityContext context) => _context = context;

        public async Task<Rating?> GetUserRatingAsync(int userId, int recipeId)
            => await _context.Ratings
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.UserId == userId && r.RecipeId == recipeId);

        public async Task<Rating> AddOrUpdateRatingAsync(Rating rating)
        {
            var existing = await GetUserRatingAsync(rating.UserId, rating.RecipeId);

            if (existing != null)
            {
                existing.Score = rating.Score;
                existing.Review = rating.Review;
                existing.UpdatedAt = DateTime.Now;

                await _context.SaveChangesAsync();
                return existing;  // ⭐ Trả về rating đã update
            }
            else
            {
                rating.CreatedAt = DateTime.Now;
                await _context.Ratings.AddAsync(rating);
                await _context.SaveChangesAsync();
                return rating;     // ⭐ rating đã được EF gán Id mới
            }
        }


        public async Task DeleteRatingAsync(int userId, int recipeId)
        {
            var rating = await GetUserRatingAsync(userId, recipeId);
            if (rating != null)
            {
                _context.Ratings.Remove(rating);
                await _context.SaveChangesAsync();
            }
        }

        public async Task<double> GetAverageScoreAsync(int recipeId)
            => await _context.Ratings
                .Where(r => r.RecipeId == recipeId)
                .AverageAsync(r => (double?)r.Score) ?? 0;

        public async Task<int> GetTotalRatingsAsync(int recipeId)
            => await _context.Ratings.CountAsync(r => r.RecipeId == recipeId);

        public async Task<Dictionary<int, int>> GetStarDistributionAsync(int recipeId)
            => await _context.Ratings
                .Where(r => r.RecipeId == recipeId)
                .GroupBy(r => r.Score)
                .Select(g => new { Score = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Score, x => x.Count);

        public async Task<Recipe?> GetRecipeWithAuthorAsync(int recipeId)
            => await _context.Recipes
                .Include(r => r.Author)
                .FirstOrDefaultAsync(r => r.Id == recipeId);
        public async Task<IEnumerable<Rating>> GetRatingsByRecipeAsync(int recipeId, int page, int pageSize)
        {
            return await _context.Ratings
                .Include(r => r.User)
                .Where(r => r.RecipeId == recipeId)
                .OrderByDescending(r => r.UpdatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }
    }
}