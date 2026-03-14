using CookingCommunity.Enums;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public class ActivityLoggerService : IActivityLoggerService
    {
        private readonly IUserActivityRepository _userActivityRepository;
        private readonly ILogger<ActivityLoggerService> _logger;

        public ActivityLoggerService(
            IUserActivityRepository userActivityRepository,
            ILogger<ActivityLoggerService> logger)
        {
            _userActivityRepository = userActivityRepository;
            _logger = logger;
        }

        #region Recipe Activities

        public async Task LogRecipeCreatedAsync(int userId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RECIPE_CREATED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã tạo công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRecipeUpdatedAsync(int userId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RECIPE_UPDATED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã cập nhật công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRecipeDeletedAsync(int userId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RECIPE_DELETED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã xóa công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRecipeFavoritedAsync(int userId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RECIPE_FAVORITED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã lưu công thức \"{recipeTitle}\" vào yêu thích"
            );
        }

        public async Task LogRecipeUnfavoritedAsync(int userId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RECIPE_UNFAVORITED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã bỏ lưu công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRecipeApprovedAsync(int adminUserId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: adminUserId,
                activityType: ActivityTypes.RECIPE_APPROVED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: $"Đã duyệt công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRecipeRejectedAsync(int adminUserId, int recipeId, string recipeTitle, string? reason = null)
        {
            var description = string.IsNullOrEmpty(reason)
                ? $"Đã từ chối công thức \"{recipeTitle}\""
                : $"Đã từ chối công thức \"{recipeTitle}\" - Lý do: {reason}";

            await LogActivitySafeAsync(
                userId: adminUserId,
                activityType: ActivityTypes.RECIPE_REJECTED,
                targetType: TargetTypes.RECIPE,
                targetId: recipeId,
                description: description
            );
        }

        #endregion

        #region User Activities

        public async Task LogFollowedUserAsync(int followerId, int followedUserId, string followedUserName)
        {
            await LogActivitySafeAsync(
                userId: followerId,
                activityType: ActivityTypes.FOLLOWED_USER,
                targetType: TargetTypes.USER,
                targetId: followedUserId,
                description: $"Đã theo dõi {followedUserName}"
            );
        }

        public async Task LogUnfollowedUserAsync(int followerId, int followedUserId, string followedUserName)
        {
            await LogActivitySafeAsync(
                userId: followerId,
                activityType: ActivityTypes.UNFOLLOWED_USER,
                targetType: TargetTypes.USER,
                targetId: followedUserId,
                description: $"Đã bỏ theo dõi {followedUserName}"
            );
        }

        #endregion

        #region Comment Activities

        public async Task LogCommentAddedAsync(int userId, int commentId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.COMMENT_ADDED,
                targetType: TargetTypes.COMMENT,
                targetId: commentId,
                description: $"Đã bình luận về công thức \"{recipeTitle}\""
            );
        }

        public async Task LogCommentDeletedAsync(int userId, int commentId, int recipeId, string recipeTitle)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.COMMENT_DELETED,
                targetType: TargetTypes.COMMENT,
                targetId: commentId,
                description: $"Đã xóa bình luận về công thức \"{recipeTitle}\""
            );
        }

        #endregion

        #region Rating Activities

        public async Task LogRatingGivenAsync(int userId, int ratingId, int recipeId, string recipeTitle, int score)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RATING_GIVEN,
                targetType: TargetTypes.RATING,
                targetId: recipeId,
                description: $"Đã đánh giá {score}⭐ cho công thức \"{recipeTitle}\""
            );
        }

        public async Task LogRatingUpdatedAsync(int userId, int ratingId, int recipeId, string recipeTitle, int oldScore, int newScore)
        {
            await LogActivitySafeAsync(
                userId: userId,
                activityType: ActivityTypes.RATING_UPDATED,
                targetType: TargetTypes.RATING,
                targetId: ratingId,
                description: $"Đã cập nhật đánh giá từ {oldScore}⭐ thành {newScore}⭐ cho công thức \"{recipeTitle}\""
            );
        }

        #endregion

        #region Private Helper

        private async Task LogActivitySafeAsync(
            int userId,
            string activityType,
            string targetType,
            int targetId,
            string? description = null)
        {
            try
            {
                var entity = new UserActivity
                {
                    UserId = userId,
                    ActivityType = activityType,
                    TargetType = targetType,
                    TargetId = targetId,
                    Description = description?.Trim(),
                    CreatedAt = DateTime.Now
                };

                await _userActivityRepository.CreateAsync(entity);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Failed to log activity. UserId: {UserId}, Type: {ActivityType}, TargetId: {TargetId}",
                    userId, activityType, targetId);
          
            }
        }

        #endregion
    }
}