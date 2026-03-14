using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IFavoriteService
    {
        Task<ApiResponse<FavoriteListResult>> GetUserFavoritesAsync(int userId, int page = 1, int pageSize = 10);
        Task<ApiResponse<object>> AddFavoriteAsync(int userId, int recipeId);
        Task<ApiResponse<object>> RemoveFavoriteAsync(int userId, int recipeId);
    }
}
