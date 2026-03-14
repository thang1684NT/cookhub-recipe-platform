using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/ratings")]
    [ApiController]
    public class RatingController : ApiBaseController<RatingController>
    {
        private readonly IRatingService _ratingService;

        public RatingController(
            ILogger<RatingController> logger,
            IRatingService ratingService
        ) : base(logger)
        {
            _ratingService = ratingService;
        }

        // ------------------------------------------------------
        // ⭐ RATE RECIPE
        // ------------------------------------------------------
        [Authorize]
        [HttpPost]
        public Task<IActionResult> RateRecipe([FromBody] RateRecipeRequestDto dto)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                var result = await _ratingService.RateRecipeAsync(userId, dto);

                return ApiResponse<RatingResponseDto>.Success(
                    result,
                    "Rating submitted successfully"
                );
            });
        }

        // ------------------------------------------------------
        // ⭐ DELETE RATING
        // ------------------------------------------------------
        [Authorize]
        [HttpDelete("{recipeId}")]
        public Task<IActionResult> DeleteRating(int recipeId)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                await _ratingService.DeleteRatingAsync(userId, recipeId);

                return ApiResponse<object>.Success(
                    null,
                    "Rating deleted successfully"
                );
            });
        }

        // ------------------------------------------------------
        // ⭐ GET SUMMARY
        // ------------------------------------------------------
        [HttpGet("summary/{recipeId}")]
        [AllowAnonymous]
        public Task<IActionResult> GetSummary(int recipeId)
        {
            return SafeAction(async () =>
            {
                var result = await _ratingService.GetRatingSummaryAsync(recipeId);
                return ApiResponse<RatingSummaryResponseDto>.Success(
                    result,
                    "Get summary successfully"
                );
            });
        }

        // ------------------------------------------------------
        // ⭐ GET MY RATING
        // ------------------------------------------------------
        [Authorize]
        [HttpGet("my/{recipeId}")]
        public Task<IActionResult> GetMyRating(int recipeId)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                var result = await _ratingService.GetMyRatingAsync(userId, recipeId);

                return ApiResponse<RatingResponseDto?>.Success(
                    result,
                    "Get my rating successfully"
                );
            });
        }

        // ------------------------------------------------------
        // ⭐ GET LIST OF RATINGS
        // ------------------------------------------------------
        [HttpGet("recipe/{recipeId}")]
        [AllowAnonymous]
        public Task<IActionResult> GetRatingsByRecipe(
            int recipeId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var result = await _ratingService.GetRatingsByRecipeAsync(recipeId, page, pageSize);
                return ApiResponse<IEnumerable<RatingResponseDto>>.Success(
                    result,
                    "Get ratings successfully"
                );
            });
        }
    }
}
