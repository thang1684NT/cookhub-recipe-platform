using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IFavoriteRepository
    {
        Task<IEnumerable<Favorite>> GetUserFavoritesAsync(int userId, int page = 1, int pageSize = 10);
        Task<Favorite?> GetFavoriteAsync(int userId, int recipeId);
        Task AddFavoriteAsync(Favorite favorite);
        Task RemoveFavoriteAsync(Favorite favorite);
        Task<int> GetUserFavoritesCountAsync(int userId);
        Task<bool> IsFavoriteAsync(int userId, int recipeId);
    }
}

