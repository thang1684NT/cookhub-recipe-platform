using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class FollowRepository : IFollowRepository
    {
        private readonly CookingCommunityContext _context;

        public FollowRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<User>> GetFollowedUsersAsync(int followerId, int page = 1, int pageSize = 10)
        {
            return await _context.Follows
                .Include(f => f.Following)
                    .ThenInclude(u => u.Role)
                .Where(f => f.FollowerId == followerId)
                .Select(f => f.Following)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<IEnumerable<User>> GetFollowersAsync(int followingId, int page = 1, int pageSize = 10)
        {
            return await _context.Follows
                .Include(f => f.Follower)
                    .ThenInclude(u => u.Role)
                .Where(f => f.FollowingId == followingId)
                .Select(f => f.Follower)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<Follow?> GetFollowAsync(int followerId, int followingId)
        {
            return await _context.Follows
                .AsNoTracking()
                .FirstOrDefaultAsync(f => f.FollowerId == followerId && f.FollowingId == followingId);
        }

        public async Task AddFollowAsync(Follow follow)
        {
            await _context.Follows.AddAsync(follow);
            await _context.SaveChangesAsync();
        }

        public async Task RemoveFollowAsync(Follow follow)
        {
            // Use ExecuteDelete to avoid entity tracking issues
            // This performs a direct DELETE query without loading the entity
            await _context.Follows
                .Where(f => f.FollowerId == follow.FollowerId && f.FollowingId == follow.FollowingId)
                .ExecuteDeleteAsync();
        }

        public async Task<bool> IsFollowingAsync(int followerId, int followingId)
        {
            return await _context.Follows
                .AnyAsync(f => f.FollowerId == followerId && f.FollowingId == followingId);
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
    }
}

