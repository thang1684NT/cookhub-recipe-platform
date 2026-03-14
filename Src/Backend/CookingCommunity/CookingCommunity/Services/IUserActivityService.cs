using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IUserActivityService
    {
        Task LogActivityAsync(int userId, string activityType, string targetType, int targetId, string? description = null);
        Task<PagedUserActivitiesResponseDto> GetUserActivitiesAsync(
       int userId,
       int page = 1,
       int pageSize = 20,
       string? targetType = null,
       DateTime? fromDate = null,
       DateTime? toDate = null);
        Task<PagedUserActivitiesResponseDto> GetActivitiesOnMyContentAsync(int userId, int page = 1, int pageSize = 20);
    }
}
