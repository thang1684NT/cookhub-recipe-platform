using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    // IReportRepository.cs
    public interface IReportRepository
    {
        Task<List<Report>> GetReportsByTargetAsync(int targetId, string? targetType = null);
        Task<List<Report>> GetAllReportsAsync(string? status = null, string? targetType = null);
        Task<Report?> GetByIdAsync(int id);
        Task UpdateAsync(Report report);
        Task AddAsync(Report report);

        // Dành cho grouped
        Task<IQueryable<Report>> QueryAsync();
    }
}
