using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using CookingCommunity.DTO.Request;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System;
using static System.Net.WebRequestMethods;

namespace CookingCommunity.Repositories
{
    public class UserRepository : IUserRepository
    {
        private readonly CookingCommunityContext _context;

        public UserRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<User?> GetUserByUsernameAsync(string username)
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        }

        public async Task<User?> GetUserByEmailAsync(string email)
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
        }

        public async Task<User?> GetUserByUsernameOrEmailAsync(string usernameOrEmail)
        {
            return await _context.Users
                .Include(u => u.Role) 
                .FirstOrDefaultAsync(u => u.Username == usernameOrEmail || u.Email == usernameOrEmail);
        }

        public async Task AddUserAsync(User user)
        {
            await _context.Users.AddAsync(user);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateUserAsync(User user)
        {
            _context.Users.Update(user);
            await _context.SaveChangesAsync();
        }

        public async Task<UserOtp?> GetOtpByUserIdAndCodeAsync(int userId, string otpCode, string purpose)
        {
            return await _context.UserOtps.FirstOrDefaultAsync(o =>
                o.UserId == userId &&
                o.OtpCode == otpCode &&
                o.Purpose == purpose &&
                o.IsUsed == false &&
                o.ExpiresAt > DateTime.Now
            );
        }
        public async Task<User?> GetUserByIdAsync(int userId)
        {
            return await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Id == userId);
        }
        
        public async Task<int> GetRecipesCountAsync(int userId)
        {
            return await _context.Recipes
                .CountAsync(r => r.AuthorId == userId);
        }
        
        public async Task<int> GetFollowersCountAsync(int userId)
        {
            return await _context.Follows
                .CountAsync(f => f.FollowingId == userId);
        }
        
        public async Task<int> GetFollowingCountAsync(int userId)
        {
            return await _context.Follows
                .CountAsync(f => f.FollowerId == userId);
        }
        
        public async Task<bool> IsFollowingAsync(int followerId, int followingId)
        {
            return await _context.Follows
                .AsNoTracking()
                .AnyAsync(f => f.FollowerId == followerId && f.FollowingId == followingId);
        }

        public async Task AddOtpAsync(UserOtp otp)
        {
            await _context.UserOtps.AddAsync(otp);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateOtpAsync(UserOtp otp)
        {
            _context.UserOtps.Update(otp);
            await _context.SaveChangesAsync();
        }
        public async Task<User?> GetUserByRefreshTokenAsync(string refreshToken)
        {
            return await _context.Users
                .FirstOrDefaultAsync(u => u.RefreshToken == refreshToken
                    && u.RefreshTokenExpiryTime > DateTime.Now);
        }

        public async Task<UserOtp?> GetLatestOtpByUserIdAsync(int userId, string purpose)
        {
            return await _context.UserOtps
                .Where(o => o.UserId == userId && o.Purpose == purpose)
                .OrderByDescending(o => o.CreatedAt)
                .FirstOrDefaultAsync();
        }
        public async Task<User?> GetUserByProviderAndUserIdAsync(string provider, string providerUserId)
        {
            return await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.LoginProvider == provider && u.ProviderUserId == providerUserId);
        }

        public async Task UpdateUserProviderAsync(User user)
        {
            _context.Users.Update(user);
            await _context.SaveChangesAsync();
        }

        public async Task<int> RecordLoginStreakAsync(int userId)
        {
            var userIdParam = new SqlParameter("@UserId", userId);

            // ✅ Thêm ToListAsync() thay vì FirstOrDefaultAsync()
            var result = await _context.Database
                .SqlQueryRaw<int>("EXEC sp_RecordLogin @UserId", userIdParam)
                .ToListAsync();

            return result.FirstOrDefault();
        }
        // UserRepository.cs
        public async Task UpdateUserLastLoginAsync(int userId, DateTime lastLogin)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                user.LastLogin = lastLogin;
                await _context.SaveChangesAsync();
            }
        }

        public async Task UpdateUserRefreshTokenAsync(int userId, string refreshToken, DateTime expiryTime)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                user.RefreshToken = refreshToken;
                user.RefreshTokenExpiryTime = expiryTime;
                await _context.SaveChangesAsync();
            }
        }


        public async Task<(List<User> Users, int Total)> GetUsersAsync(FilterUserRequest filter)
        {
            var query = _context.Users.AsQueryable();

            if (!string.IsNullOrEmpty(filter.Search))
            {
                query = query.Where(u => u.FullName.Contains(filter.Search) || u.Username.Contains(filter.Search) || u.Email.Contains(filter.Search));
            }

            if (!string.IsNullOrEmpty(filter.Role))
            {
                query = query.Where(u => u.Role.Name == filter.Role);
            }

            if (!string.IsNullOrEmpty(filter.Status))
            {
                query = query.Where(u => u.Status == filter.Status);
            }

            var total = await query.CountAsync();
            var users = await query
                .Include(u => u.Role)
                .Skip((filter.Page - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToListAsync();

            return (users, total);
        }

        public async Task<(List<UserActivityLog> Logs, int Total)> GetUserActivityLogsAsync(
            int userId, 
            string? activityType, 
            DateTime? startDate, 
            DateTime? endDate,
            int page, 
            int pageSize)
        {
            var query = _context.UserActivityLogs
                .Where(log => log.UserId == userId);

            // Filter by activity type if provided
            if (!string.IsNullOrEmpty(activityType))
            {
                query = query.Where(log => log.ActivityType == activityType);
            }

            // Filter by date range if provided
            if (startDate.HasValue)
            {
                query = query.Where(log => log.CreatedAt >= startDate.Value);
            }

            if (endDate.HasValue)
            {
                // Add one day to include the entire end date
                var endDateInclusive = endDate.Value.AddDays(1);
                query = query.Where(log => log.CreatedAt < endDateInclusive);
            }

            // Get total count
            var total = await query.CountAsync();

            // Get paginated results, ordered by newest first
            var logs = await query
                .OrderByDescending(log => log.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (logs, total);
        }

        public async Task<IEnumerable<User>> GetUsersByRolesAsync(IEnumerable<string> roleNames)
        {
            return await _context.Users
                .Include(u => u.Role)
                .Where(u => u.Role != null && roleNames.Contains(u.Role.Name))
                .ToListAsync();
        }


        //======================admin tạo thủ công tài khoản====================================================================
        public async Task<bool> CheckUsernameOrEmailExistsAsync(string username, string email)
        {
            return await _context.Users
                .AnyAsync(u => u.Username == username || u.Email == email);
        }

        public async Task AddUserByAdminAsync(User user)
        {
            await _context.Users.AddAsync(user);
            await _context.SaveChangesAsync();
        }
    }

}
