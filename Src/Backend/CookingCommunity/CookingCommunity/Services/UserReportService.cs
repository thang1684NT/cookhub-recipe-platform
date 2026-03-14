using System;
using System.Threading.Tasks;
using System.Text.Json;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Data;
using CookingCommunity.Models;
using CookingCommunity.Repositories;

namespace CookingCommunity.Services
{
    public class UserReportService : IUserReportService
    {
        private readonly ReportRepository _reportRepository;
        private readonly CookingCommunityContext _context;
        private readonly INotificationEventService _notificationEventService;
        private readonly INotificationService _notificationService; // THÊM DÒNG NÀY
        public UserReportService(ReportRepository reportRepository, CookingCommunityContext context, INotificationEventService notificationEventService, INotificationService notificationService)
        {
            _reportRepository = reportRepository;
            _context = context;
            _notificationEventService = notificationEventService;
            _notificationService = notificationService;
        }

        public async Task<ReportResponse> CreateReportAsync(CreateReportRequest request, int reporterId)
        {
            if (request.EntityType == null || (request.EntityType.ToUpper() != "RECIPE" && request.EntityType.ToUpper() != "COMMENT" && request.EntityType.ToUpper() != "USER"))
            {
                throw new ArgumentException("Invalid EntityType. Only 'RECIPE', 'COMMENT', and 'USER' are allowed.");
            }

            // Create new Report model instance
            var report = new Report
            {
                ReporterId = reporterId,
                TargetId = request.EntityId,
                TargetType = request.EntityType.ToUpper(),
                Reason = request.Reason,
                Status = "PENDING",
                CreatedAt = DateTime.Now
            };

            // Snapshot target info (author id + short content/title) to DescriptionTemp
            try
            {
                switch (report.TargetType)
                {
                  

                    case "COMMENT":
                        var comment = await _context.Comments.FindAsync(report.TargetId);
                        if (comment != null)
                        {
                            // CHỈ LƯU NỘI DUNG THÔI – SẠCH SẼ VĨNH VIỄN
                            report.DescriptionTemp = comment.Content;
                        }
                        break;

                    case "RECIPE":
                        var recipe = await _context.Recipes.FindAsync(report.TargetId);
                        if (recipe != null)
                        {
                            report.DescriptionTemp = recipe.Title; // chỉ lưu tiêu đề
                        }
                        break;

                    case "USER":
                        var user = await _context.Users.FindAsync(report.TargetId);
                        if (user != null)
                        {
                            report.DescriptionTemp = user.Username; // chỉ lưu username
                        }
                        break;
                }
            }
            catch
            {
                // Best-effort snapshot; do not block report creation on failures
            }

            // Save report using repository
            await _reportRepository.AddAsync(report);

            // Notify moderators
            // XÓA DÒNG GỌI NotificationEventService
            await _notificationEventService.NotifyModeratorNewReportAsync(report.Id, report.TargetType);

            // THAY BẰNG GỌI CÁI CỦA MÀY – ĐÚNG 100%
            await _notificationService.SendAdminReportPendingAlertAsync(
                reportId: report.Id,
                reportType: report.TargetType, // "RECIPE", "COMMENT", "USER"
                reportedEntityTitle: await GetTargetName(report.TargetType, report.TargetId),
                reporterUsername: (await _context.Users.FindAsync(reporterId))?.Username ?? "Ẩn danh",
                reason: report.Reason ?? ""
            );
            // Map to ReportResponse DTO
            var response = new ReportResponse
            {
                Id = report.Id,
                ReporterUsername = (await _context.Users.FindAsync(reporterId))?.Username ?? "unknown",
                Reason = report.Reason,
                Status = report.Status,
                CreatedAt = report.CreatedAt ?? DateTime.Now,
                TargetId = report.TargetId,
                TargetType = report.TargetType,
                TargetName = await GetTargetName(report.TargetType, report.TargetId),
                AuthorUsername = await GetTargetAuthorUsername(report.TargetType, report.TargetId)
            };

            return response;
        }

        private async Task<string> GetTargetName(string targetType, int targetId)
        {
            if (targetType == "RECIPE")
            {
                var recipe = await _context.Recipes.FindAsync(targetId);
                return recipe?.Title ?? "";
            }
            else if (targetType == "COMMENT")
            {
                var comment = await _context.Comments.FindAsync(targetId);
                var content = comment?.Content ?? "";
                return content.Length > 50 ? content.Substring(0, 50) + "..." : content;
            }
            else if (targetType == "USER")
            {
                var user = await _context.Users.FindAsync(targetId);
                return user?.Username ?? "";
            }
            return "";
        }

        private async Task<string> GetTargetAuthorUsername(string targetType, int targetId)
        {
            if (targetType == "RECIPE")
            {
                var recipe = await _context.Recipes.FindAsync(targetId);
                if (recipe != null)
                {
                    var user = await _context.Users.FindAsync(recipe.AuthorId);
                    return user?.Username ?? "";
                }
            }
            else if (targetType == "COMMENT")
            {
                var comment = await _context.Comments.FindAsync(targetId);
                if (comment != null)
                {
                    var user = await _context.Users.FindAsync(comment.UserId);
                    return user?.Username ?? "";
                }
            }
            else if (targetType == "USER")
            {
                var user = await _context.Users.FindAsync(targetId);
                return user?.Username ?? "";
            }
            return "";
        }
    }
}
