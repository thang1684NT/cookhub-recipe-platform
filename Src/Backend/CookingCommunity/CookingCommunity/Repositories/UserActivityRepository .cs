using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class UserActivityRepository : IUserActivityRepository
    {
        private readonly CookingCommunityContext _context;

        public UserActivityRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<UserActivity> CreateAsync(UserActivity activity)
        {
            _context.UserActivities.Add(activity);
            await _context.SaveChangesAsync();
            return activity;
        }

        public async Task<List<UserActivity>> GetByUserIdAsync(
        int userId,
        int page,
        int pageSize,
        string? targetType = null,
        DateTime? fromDate = null,
        DateTime? toDate = null)
        {
            var query = _context.UserActivities
                .Where(a => a.UserId == userId);

            if (!string.IsNullOrWhiteSpace(targetType))
                query = query.Where(a => a.TargetType == targetType);

            if (fromDate.HasValue)
                query = query.Where(a => a.CreatedAt >= fromDate.Value);

            if (toDate.HasValue)
            {
                // Lấy đến hết ngày (23:59:59.999)
                var endOfDay = toDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(a => a.CreatedAt <= endOfDay);
            }

            return await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> CountByUserIdAsync(
            int userId,
            string? targetType = null,
            DateTime? fromDate = null,
            DateTime? toDate = null)
        {
            var query = _context.UserActivities
                .Where(a => a.UserId == userId);

            if (!string.IsNullOrWhiteSpace(targetType))
                query = query.Where(a => a.TargetType == targetType);

            if (fromDate.HasValue)
                query = query.Where(a => a.CreatedAt >= fromDate.Value);

            if (toDate.HasValue)
            {
                var endOfDay = toDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(a => a.CreatedAt <= endOfDay);
            }

            return await query.CountAsync();
        }

        public async Task<List<UserActivity>> GetActivitiesOnUserContentAsync(int userId, int page, int pageSize)
        {
            var myRecipeIds = await _context.Recipes
                .Where(r => r.AuthorId == userId)
                .Select(r => r.Id)
                .ToListAsync();

            return await _context.UserActivities
                .Where(a => a.UserId != userId &&
                           ((a.TargetType == "RECIPE" && myRecipeIds.Contains(a.TargetId)) ||
                            (a.TargetType == "USER" && a.TargetId == userId)))
                .OrderByDescending(a => a.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> CountActivitiesOnUserContentAsync(int userId)
        {
            var myRecipeIds = await _context.Recipes
                .Where(r => r.AuthorId == userId)
                .Select(r => r.Id)
                .ToListAsync();

            return await _context.UserActivities
                .Where(a => a.UserId != userId &&
                           ((a.TargetType == "RECIPE" && myRecipeIds.Contains(a.TargetId)) ||
                            (a.TargetType == "USER" && a.TargetId == userId)))
                .CountAsync();
        }
        public async Task<Dictionary<int, int>> GetCommentRecipeMapAsync(List<int> commentIds)
        {
            if (!commentIds.Any())
                return new Dictionary<int, int>();

            return await _context.Comments
                .Where(c => commentIds.Contains(c.Id))
                .ToDictionaryAsync(c => c.Id, c => c.RecipeId);
        }
    }
}
