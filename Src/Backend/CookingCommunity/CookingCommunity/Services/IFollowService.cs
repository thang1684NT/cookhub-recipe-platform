using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IFollowService
    {
        Task<ApiResponse<object>> FollowUserAsync(int followerId, int followingId);
        Task<ApiResponse<object>> UnfollowUserAsync(int followerId, int followingId);
        Task<ApiResponse<IEnumerable<UserDto>>> GetFollowingAsync(int userId, int page = 1, int pageSize = 10);
        Task<ApiResponse<IEnumerable<UserDto>>> GetFollowersAsync(int userId, int page = 1, int pageSize = 10);
    }
}
