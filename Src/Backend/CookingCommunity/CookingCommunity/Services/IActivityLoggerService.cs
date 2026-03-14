namespace CookingCommunity.Services
{
    public interface IActivityLoggerService
    {
        Task LogRecipeCreatedAsync(int userId, int recipeId, string recipeTitle);
        Task LogRecipeUpdatedAsync(int userId, int recipeId, string recipeTitle);
        Task LogRecipeDeletedAsync(int userId, int recipeId, string recipeTitle);
        Task LogRecipeFavoritedAsync(int userId, int recipeId, string recipeTitle);
        Task LogRecipeUnfavoritedAsync(int userId, int recipeId, string recipeTitle);
        Task LogRecipeApprovedAsync(int adminUserId, int recipeId, string recipeTitle);
        Task LogRecipeRejectedAsync(int adminUserId, int recipeId, string recipeTitle, string? reason = null);

        // User Activities
        Task LogFollowedUserAsync(int followerId, int followedUserId, string followedUserName);
        Task LogUnfollowedUserAsync(int followerId, int followedUserId, string followedUserName);

        // Comment Activities
        Task LogCommentAddedAsync(int userId, int commentId, int recipeId, string recipeTitle);
        Task LogCommentDeletedAsync(int userId, int commentId, int recipeId, string recipeTitle);

        // Rating Activities
        Task LogRatingGivenAsync(int userId, int ratingId, int recipeId, string recipeTitle, int score);
        Task LogRatingUpdatedAsync(int userId, int ratingId, int recipeId, string recipeTitle, int oldScore, int newScore);
    }
}
