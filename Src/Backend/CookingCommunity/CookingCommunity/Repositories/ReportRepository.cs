using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    // ReportRepository.cs
    public class ReportRepository : IReportRepository
    {
        private readonly CookingCommunityContext _context;

        public ReportRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<List<Report>> GetReportsByTargetAsync(int targetId, string? targetType = null)
        {
            var query = _context.Reports
                .Include(r => r.Reporter)
                .Include(r => r.HandledByNavigation)
                .Where(r => r.TargetId == targetId);

            if (!string.IsNullOrEmpty(targetType))
                query = query.Where(r => r.TargetType == targetType);

            // CHỈ LẤY BÁO CÁO CHƯA XỬ LÝ XONG HOẶC ĐANG XỬ LÝ
            query = query.Where(r => r.Status == "PENDING" || r.Status == "REVIEWING");

            return await query
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }
        public async Task<List<Report>> GetAllReportsAsync(string? status = null, string? targetType = null)
        {
            var query = _context.Reports.AsQueryable();

            if (!string.IsNullOrEmpty(status))
                query = query.Where(r => r.Status == status);

            if (!string.IsNullOrEmpty(targetType))
                query = query.Where(r => r.TargetType == targetType);

            return await query
                .Include(r => r.Reporter)
                .Include(r => r.HandledByNavigation)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }

        public async Task<Report?> GetByIdAsync(int id)
        {
            return await _context.Reports
                .Include(r => r.Reporter)
                .Include(r => r.HandledByNavigation)
                .FirstOrDefaultAsync(r => r.Id == id);
        }

        public async Task UpdateAsync(Report report)
        {
            _context.Reports.Update(report);
            await _context.SaveChangesAsync();
        }

        public async Task AddAsync(Report report)
        {
            _context.Reports.Add(report);
            await _context.SaveChangesAsync();
        }

        public Task<IQueryable<Report>> QueryAsync() => Task.FromResult(_context.Reports.AsQueryable());
    }
}
