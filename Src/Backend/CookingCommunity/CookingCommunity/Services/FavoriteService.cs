using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.Extensions.Logging;
using System.Collections.Generic;
using System.Linq;

namespace CookingCommunity.Services
{
    public class FavoriteService : IFavoriteService
    {
        private readonly IFavoriteRepository _favoriteRepository;
        private readonly IRecipeRepository _recipeRepository;
        private readonly INotificationEventService _notificationEventService;
        private readonly IActivityLoggerService _activityLogger;
        private readonly ILogger<FavoriteService> _logger;

        public FavoriteService(
            IFavoriteRepository favoriteRepository,
            IRecipeRepository recipeRepository,
            INotificationEventService notificationEventService,
            IActivityLoggerService activityLogger,
            ILogger<FavoriteService> logger)
        {
            _favoriteRepository = favoriteRepository;
            _recipeRepository = recipeRepository;
            _notificationEventService = notificationEventService;
            _activityLogger = activityLogger;
            _logger = logger;
        }

        public async Task<ApiResponse<FavoriteListResult>> GetUserFavoritesAsync(int userId, int page = 1, int pageSize = 10)
        {
            var favorites = await _favoriteRepository.GetUserFavoritesAsync(userId, page, pageSize);
            var totalCount = await _favoriteRepository.GetUserFavoritesCountAsync(userId);

            var recipes = new List<RecipeDto>();
            foreach (var favorite in favorites)
            {
                var recipe = favorite.Recipe ?? await _recipeRepository.GetRecipeByIdAsync(favorite.RecipeId);
                if (recipe == null)
                {
                    _logger.LogWarning("Favorite {FavoriteId} references missing recipe {RecipeId}", favorite.Id, favorite.RecipeId);
                    continue;
                }

                recipes.Add(MapRecipeToDto(recipe, true));
            }

            var result = new FavoriteListResult
            {
                Recipes = recipes,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<FavoriteListResult>.Success(result, "Favorites retrieved successfully");
        }

        public async Task<ApiResponse<object>> AddFavoriteAsync(int userId, int recipeId)
        {
            var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
            if (recipe == null)
            {
                return ApiResponse<object>.Fail("Recipe not found", 404);
            }

            var existing = await _favoriteRepository.GetFavoriteAsync(userId, recipeId);
            if (existing != null)
            {
                return ApiResponse<object>.Fail("Recipe already in favorites", 400);
            }

            var favorite = new Favorite
            {
                UserId = userId,
                RecipeId = recipeId,
                CreatedAt = DateTime.Now
            };
            //log activity
            await _activityLogger.LogRecipeFavoritedAsync(
               userId: userId,
               recipeId: recipeId,
               recipeTitle: recipe.Title
           );
            await _favoriteRepository.AddFavoriteAsync(favorite);
            await _notificationEventService.NotifyRecipeLikedAsync(userId, recipeId);

            return ApiResponse<object>.Success(null, "Recipe added to favorites");
        }

        public async Task<ApiResponse<object>> RemoveFavoriteAsync(int userId, int recipeId)
        {
            var favorite = await _favoriteRepository.GetFavoriteAsync(userId, recipeId);
            if (favorite == null)
            {
                return ApiResponse<object>.Fail("Favorite not found", 404);
            }

            await _favoriteRepository.RemoveFavoriteAsync(favorite);
            return ApiResponse<object>.Success(null, "Recipe removed from favorites");
        }

        private static RecipeDto MapRecipeToDto(Recipe recipe, bool isFavorited)
        {
            return new RecipeDto
            {
                Id = recipe.Id,
                Title = recipe.Title,
                Description = recipe.Description,
                ThumbnailUrl = recipe.ThumbnailUrl,
                AuthorId = recipe.AuthorId,
                AuthorName = recipe.Author?.FullName,
                AuthorUsername = recipe.Author?.Username,
                CountryId = recipe.CountryId,
                CountryName = recipe.Country?.Name,
                CookingTime = recipe.CookingTime,
                ServingSize = recipe.ServingSize,
                Difficulty = recipe.Difficulty,
                Status = recipe.Status,
                CreatedAt = recipe.CreatedAt,
                LikesCount = recipe.Favorites?.Count ?? 0,
                CommentsCount = recipe.Comments?.Count ?? 0,
                AverageRating = recipe.Ratings?.Any() == true
                    ? recipe.Ratings.Average(r => (double?)r.Score)
                    : null,
                Categories = recipe.Categories?.Select(c => c.Name).ToList() ?? new List<string>(),
                Tags = recipe.Tags?.Select(t => t.Name).ToList() ?? new List<string>(),
                IsFavorited = isFavorited
            };
        }
    }
}
