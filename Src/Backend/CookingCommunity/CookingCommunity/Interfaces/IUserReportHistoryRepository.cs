using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IUserReportHistoryRepository
    {
        Task<List<Report>> GetMyReportsAsync(
            int userId, 
            int page, 
            int pageSize, 
            string? status = null, 
            string? targetType = null);

        Task<int> GetMyReportsCountAsync(
            int userId, 
            string? status = null, 
            string? targetType = null);

        Task<List<Report>> GetReportsAgainstMeAsync(
            int userId, 
            int page, 
            int pageSize, 
            string? status = null,
            string? targetType = null);

        Task<int> GetReportsAgainstMeCountAsync(
            int userId, 
            string? status = null ,
            string? targetType = null);

        Task<Report?> GetReportByIdAsync(int reportId);

        Task<bool> DeleteReportAsync(Report report);
    }
}
