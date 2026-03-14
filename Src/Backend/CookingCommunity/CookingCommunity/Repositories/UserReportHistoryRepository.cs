using CookingCommunity.Data;
using CookingCommunity.Enums;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class UserReportHistoryRepository : IUserReportHistoryRepository
    {
        private readonly CookingCommunityContext _context;

        public UserReportHistoryRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<List<Report>> GetMyReportsAsync(
            int userId,
            int page,
            int pageSize,
            string? status = null,
            string? targetType = null)
        {
            var query = _context.Reports
                .Where(r => r.ReporterId == userId);

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(r => r.Status == status.ToUpper());
            }

            if (!string.IsNullOrEmpty(targetType))
            {
                query = query.Where(r => r.TargetType == targetType.ToUpper());
            }

            return await query
                .OrderByDescending(r => r.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetMyReportsCountAsync(
            int userId,
            string? status = null,
            string? targetType = null)
        {
            var query = _context.Reports
                .Where(r => r.ReporterId == userId);

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(r => r.Status == status.ToUpper());
            }

            if (!string.IsNullOrEmpty(targetType))
            {
                query = query.Where(r => r.TargetType == targetType.ToUpper());
            }

            return await query.CountAsync();
        }

        public async Task<List<Report>> GetReportsAgainstMeAsync(
            int userId,
            int page,
            int pageSize,
            string? status = null,
            string? targetType = null)
        {
            // Get user's recipe IDs
            var recipeIds = await _context.Recipes
                .Where(r => r.AuthorId == userId)
                .Select(r => r.Id)
                .ToListAsync();

            // Get user's comment IDs
            var commentIds = await _context.Comments
                .Where(c => c.UserId == userId)
                .Select(c => c.Id)
                .ToListAsync();

            var query = _context.Reports
                .Where(r =>
                    (r.TargetType == "USER" && r.TargetId == userId) ||
                    (r.TargetType == "RECIPE" && recipeIds.Contains(r.TargetId)) ||
                    (r.TargetType == "COMMENT" && commentIds.Contains(r.TargetId)));

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(r => r.Status == status.ToUpper());
            }
            if (!string.IsNullOrEmpty(targetType))
            {
                query = query.Where(r => r.TargetType == targetType.ToUpper());
            }

            return await query
                .OrderByDescending(r => r.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetReportsAgainstMeCountAsync(
            int userId,
            string? status = null, string? targetType = null)
        {
            var recipeIds = await _context.Recipes
                .Where(r => r.AuthorId == userId)
                .Select(r => r.Id)
                .ToListAsync();

            var commentIds = await _context.Comments
                .Where(c => c.UserId == userId)
                .Select(c => c.Id)
                .ToListAsync();

            var query = _context.Reports
                .Where(r =>
                    (r.TargetType == "USER" && r.TargetId == userId) ||
                    (r.TargetType == "RECIPE" && recipeIds.Contains(r.TargetId)) ||
                    (r.TargetType == "COMMENT" && commentIds.Contains(r.TargetId)));

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(r => r.Status == status.ToUpper());
            }
            if (!string.IsNullOrEmpty(targetType))
            {
                query = query.Where(r => r.TargetType == targetType.ToUpper());
            }

            return await query.CountAsync();
        }

        public async Task<Report?> GetReportByIdAsync(int reportId)
        {
            return await _context.Reports.FindAsync(reportId);
        }

        public async Task<bool> DeleteReportAsync(Report report)
        {
            try
            {
                _context.Reports.Remove(report);
                await _context.SaveChangesAsync();
                return true;
            }
            catch
            {
                return false;
            }
        }
    }
}
