using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IUserReportService
    {
        Task<ReportResponse> CreateReportAsync(CreateReportRequest request, int reporterId);
    }
}
