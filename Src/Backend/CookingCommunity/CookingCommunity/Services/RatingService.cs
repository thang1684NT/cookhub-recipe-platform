using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Enums;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using FluentValidation;

namespace CookingCommunity.Services
{
    public class RatingService : IRatingService
    {
        private readonly IRatingRepository _ratingRepo;
        private readonly IRecipeRepository _recipeRepo;
        private readonly INotificationEventService _notificationEventService;
        private readonly IActivityLoggerService _activityLogger;
        private readonly IMapper _mapper;
        private readonly IValidator<RateRecipeRequestDto> _validator;

        public RatingService(
            IRatingRepository ratingRepo,
            IRecipeRepository recipeRepo,
            INotificationEventService notificationEventService,
           IActivityLoggerService activityLogger,
            IMapper mapper,
            IValidator<RateRecipeRequestDto> validator)
        {
            _ratingRepo = ratingRepo;
            _recipeRepo = recipeRepo;
            _notificationEventService = notificationEventService;
            _mapper = mapper;
            _validator = validator;
            _activityLogger = activityLogger;
        }

        // -------------------------------------------------------
        // ⭐ RATE RECIPE
        // -------------------------------------------------------
        public async Task<RatingResponseDto> RateRecipeAsync(int userId, RateRecipeRequestDto dto)
        {
            var recipe = await _recipeRepo.GetRecipeByIdAsync(dto.RecipeId);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            var rating = new Rating
            {
                UserId = userId,
                RecipeId = dto.RecipeId,
                Score = dto.Score,
                Review = dto.Review?.Trim(),
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            };

            // ⭐ Lấy về rating thật (đã update hoặc add)
            var savedRating = await _ratingRepo.AddOrUpdateRatingAsync(rating);        
            
                // New rating
                await _activityLogger.LogRatingGivenAsync(
                    userId: userId,
                    ratingId: savedRating.Id,
                    recipeId: dto.RecipeId,
                    recipeTitle: recipe.Title,
                    score: dto.Score
                );

            if (recipe.AuthorId != userId)
            {
                await _notificationEventService.NotifyRecipeRatedAsync(
                    userId,
                    dto.RecipeId,
                    dto.Score
                );
            }

            // ⭐ Map savedRating — không bao giờ sai Id
            return _mapper.Map<RatingResponseDto>(savedRating);
        }


 
        public async Task DeleteRatingAsync(int userId, int recipeId)
        {
            var exists = await _ratingRepo.GetUserRatingAsync(userId, recipeId);
            if (exists == null)
                throw new AppException(ErrorCode.YOU_NOT_RATING);

            await _ratingRepo.DeleteRatingAsync(userId, recipeId);
        }

        
        public async Task<RatingSummaryResponseDto> GetRatingSummaryAsync(int recipeId)
        {
            var recipe = await _recipeRepo.GetRecipeByIdAsync(recipeId);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            var avg = await _ratingRepo.GetAverageScoreAsync(recipeId);
            var total = await _ratingRepo.GetTotalRatingsAsync(recipeId);
            var dist = await _ratingRepo.GetStarDistributionAsync(recipeId);

            return new RatingSummaryResponseDto
            {
                AverageScore = Math.Round(avg, 1),
                TotalRatings = total,
                StarDistribution = dist ?? new Dictionary<int, int>()
            };
        }

     
        public async Task<RatingResponseDto?> GetMyRatingAsync(int userId, int recipeId)
        {
            var rating = await _ratingRepo.GetUserRatingAsync(userId, recipeId);
            return rating == null ? null : _mapper.Map<RatingResponseDto>(rating);
        }

     
        public async Task<IEnumerable<RatingResponseDto>> GetRatingsByRecipeAsync(
            int recipeId,
            int page = 1,
            int pageSize = 10)
        {
            var recipe = await _recipeRepo.GetRecipeByIdAsync(recipeId);
            if (recipe == null)
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            var ratings = await _ratingRepo.GetRatingsByRecipeAsync(recipeId, page, pageSize);
            return _mapper.Map<IEnumerable<RatingResponseDto>>(ratings);
        }
    }
}
