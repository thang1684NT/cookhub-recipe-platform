using CookingCommunity.DTO.Request;
using CookingCommunity.Models;
using static System.Net.WebRequestMethods;

namespace CookingCommunity.Interfaces
{
    public interface IUserRepository
    {
        Task<User?> GetUserByUsernameAsync(string username);
        Task<User?> GetUserByEmailAsync(string email);
        Task<User?> GetUserByUsernameOrEmailAsync(string usernameOrEmail);
        Task AddUserAsync(User user);
        Task UpdateUserAsync(User user);
        Task<UserOtp?> GetOtpByUserIdAndCodeAsync(int userId, string otpCode, string purpose);
        Task AddOtpAsync(UserOtp otp);
        Task UpdateOtpAsync(UserOtp otp);
        Task<User?> GetUserByRefreshTokenAsync(string refreshToken);
        Task<UserOtp?> GetLatestOtpByUserIdAsync(int userId, string purpose);

        Task<User?> GetUserByIdAsync(int userId);
        Task<User?> GetUserByProviderAndUserIdAsync(string provider, string providerUserId);
                Task UpdateUserProviderAsync(User user);
         Task<int> RecordLoginStreakAsync(int userId);

  
        Task UpdateUserLastLoginAsync(int userId, DateTime lastLogin);
        Task UpdateUserRefreshTokenAsync(int userId, string refreshToken, DateTime expiryTime);
        Task<int> GetRecipesCountAsync(int userId);
        Task<int> GetFollowersCountAsync(int userId);
        Task<int> GetFollowingCountAsync(int userId);
        Task<bool> IsFollowingAsync(int followerId, int followingId);
        Task<(List<User> Users, int Total)> GetUsersAsync(FilterUserRequest filter);
        Task<(List<UserActivityLog> Logs, int Total)> GetUserActivityLogsAsync(
            int userId, 
            string? activityType, 
            DateTime? startDate, 
            DateTime? endDate,
            int page, 
            int pageSize);

        Task<IEnumerable<User>> GetUsersByRolesAsync(IEnumerable<string> roleNames);


        Task<bool> CheckUsernameOrEmailExistsAsync(string username, string email);
        Task AddUserByAdminAsync(User user);
    }
}
