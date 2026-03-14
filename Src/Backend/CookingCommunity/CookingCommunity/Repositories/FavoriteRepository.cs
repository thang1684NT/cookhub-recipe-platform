using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class FavoriteRepository : IFavoriteRepository
    {
        private readonly CookingCommunityContext _context;

        public FavoriteRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Favorite>> GetUserFavoritesAsync(int userId, int page = 1, int pageSize = 10)
        {
            return await _context.Favorites
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Author)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Country)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Categories)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Tags)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Favorites)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Comments)
                .Include(f => f.Recipe)
                    .ThenInclude(r => r.Ratings)
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<Favorite?> GetFavoriteAsync(int userId, int recipeId)
        {
            return await _context.Favorites
                .FirstOrDefaultAsync(f => f.UserId == userId && f.RecipeId == recipeId);
        }

        public async Task AddFavoriteAsync(Favorite favorite)
        {
            await _context.Favorites.AddAsync(favorite);
            await _context.SaveChangesAsync();
        }

        public async Task RemoveFavoriteAsync(Favorite favorite)
        {
            _context.Favorites.Remove(favorite);
            await _context.SaveChangesAsync();
        }

        public async Task<int> GetUserFavoritesCountAsync(int userId)
        {
            return await _context.Favorites
                .CountAsync(f => f.UserId == userId);
        }

        public async Task<bool> IsFavoriteAsync(int userId, int recipeId)
        {
            return await _context.Favorites
                .AnyAsync(f => f.UserId == userId && f.RecipeId == recipeId);
        }
    }
}

