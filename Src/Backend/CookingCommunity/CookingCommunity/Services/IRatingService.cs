using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Interfaces
{
    public interface IRatingService
    {
        Task<RatingResponseDto> RateRecipeAsync(int userId, RateRecipeRequestDto dto);
        Task DeleteRatingAsync(int userId, int recipeId);
        Task<RatingSummaryResponseDto> GetRatingSummaryAsync(int recipeId);
        Task<RatingResponseDto?> GetMyRatingAsync(int userId, int recipeId);
        Task<IEnumerable<RatingResponseDto>> GetRatingsByRecipeAsync(int recipeId, int page = 1, int pageSize = 10);
    }
}
