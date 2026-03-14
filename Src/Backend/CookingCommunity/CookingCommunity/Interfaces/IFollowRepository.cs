using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IFollowRepository
    {
        Task<IEnumerable<User>> GetFollowedUsersAsync(int followerId, int page = 1, int pageSize = 10);
        Task<IEnumerable<User>> GetFollowersAsync(int followingId, int page = 1, int pageSize = 10);
        Task<Follow?> GetFollowAsync(int followerId, int followingId);
        Task AddFollowAsync(Follow follow);
        Task RemoveFollowAsync(Follow follow);
        Task<bool> IsFollowingAsync(int followerId, int followingId);
        Task<int> GetFollowersCountAsync(int userId);
        Task<int> GetFollowingCountAsync(int userId);
    }
}

