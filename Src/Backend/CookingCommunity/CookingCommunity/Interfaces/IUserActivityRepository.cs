using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IUserActivityRepository
    {
        Task<UserActivity> CreateAsync(UserActivity activity);

        Task<List<UserActivity>> GetByUserIdAsync(
            int userId,
            int page,
            int pageSize,
            string? targetType = null,
            DateTime? fromDate = null,
            DateTime? toDate = null);

        Task<int> CountByUserIdAsync(
            int userId,
            string? targetType = null,
            DateTime? fromDate = null,
            DateTime? toDate = null);
        Task<List<UserActivity>> GetActivitiesOnUserContentAsync(int userId, int page, int pageSize);
        Task<int> CountActivitiesOnUserContentAsync(int userId);
        Task<Dictionary<int, int>> GetCommentRecipeMapAsync(List<int> commentIds);
    }
}
