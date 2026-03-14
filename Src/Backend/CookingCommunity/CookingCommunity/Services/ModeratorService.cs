using AutoMapper;
using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class ModeratorService : IModeratorService
    {
        private readonly IRecipeRepository _recipeRepo;
        private readonly IMapper _mapper;
        private readonly CookingCommunityContext _context;
        private readonly INotificationEventService _notificationEventService;
        private readonly IReportService _reportService;

        public ModeratorService(
            IRecipeRepository recipeRepo,
            IMapper mapper,
            CookingCommunityContext context,
            INotificationEventService notificationEventService,
            IReportService reportService)
        {
            _recipeRepo = recipeRepo;
            _mapper = mapper;
            _context = context;
            _notificationEventService = notificationEventService;
            _reportService = reportService;
        }

        // ------------------------
        // RECIPES FOR MODERATION
        // ------------------------
        public async Task<RecipeListResponseDto> GetRecipesForModerationAsync(string? search, string? status, int? categoryId, string? sortBy, int page, int pageSize, int? moderatorId = null)
        {
            return await _recipeRepo.GetRecipesForModerationAsync(search, status, categoryId, sortBy, page, pageSize, moderatorId);
        }

        // ------------------------
        // RECIPE ACTIONS
        // ------------------------
        public async Task<ApiResponse<object>> ApproveRecipeAsync(int id, int moderatorId)
        {
            var success = await _recipeRepo.UpdateStatusAsync(id, "APPROVED", moderatorId);
            if (!success)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            try
            {
                await _notificationEventService.NotifyRecipeApprovedAsync(id);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] Moderator approve recipe {id} failed: {ex.Message}");
            }

            return ApiResponse<object>.Success(new { message = "Duyệt thành công" });
        }

        public async Task<ApiResponse<object>> RejectRecipeAsync(int id, int moderatorId, CreateApproveRejectRequest request)
        {
            var success = await _recipeRepo.UpdateStatusAsync(id, "REJECTED", moderatorId, request.Reason);
            if (!success)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            try
            {
                await _notificationEventService.NotifyRecipeRejectedAsync(id, request.Reason ?? string.Empty);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] Moderator reject recipe {id} failed: {ex.Message}");
            }

            return ApiResponse<object>.Success(new { message = "Từ chối thành công" });
        }
        public async Task<ApiResponse<object>> DeleteRecipeAsync(int id)
            => await _recipeRepo.DeleteAsync(id)
                ? ApiResponse<object>.Success(new { message = "Xóa thành công" })
                : throw new AppException(ErrorCode.USER_NOT_FOUND);

        public async Task<ApiResponse<List<ApprovalResponse>>> GetRecipeHistoryAsync(int recipeId)
        {
            var history = await _recipeRepo.GetRecipeHistoryAsync(recipeId);
            var dtos = _mapper.Map<List<ApprovalResponse>>(history);
            return ApiResponse<List<ApprovalResponse>>.Success(dtos);
        }

        public async Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId)
        {
            var reports = await _recipeRepo.GetRecipeReportsAsync(recipeId);
            var dtos = _mapper.Map<List<ReportResponse>>(reports);
            return ApiResponse<List<ReportResponse>>.Success(dtos);
        }

        public async Task<ApiResponse<object>> HideRecipeAsync(int id, int moderatorId, string reason)
        {
            var success = await _recipeRepo.HideRecipeAsync(id, moderatorId, reason);
            if (!success) throw new AppException(ErrorCode.RECIPE_NOT_FOUND);
            return ApiResponse<object>.Success(new { message = "Đã vô hiệu hóa bài viết" });
        }

        // ------------------------
        // REPORTS
        // ------------------------
        public async Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason)
        {
            // Delegate report resolution to the centralized ReportService to keep logic consistent
            if (_reportService == null)
                throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR, "Report service not configured");

            return await _reportService.ResolveReportAsync(reportId, moderatorId, isValid, reason);
        }

        public async Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason)
            => await ResolveReportAsync(reportId, moderatorId, false, reason);

        public async Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId)
        {
            if (_reportService == null)
                throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR, "Report service not configured");

            return await _reportService.StartReviewReportAsync(reportId, moderatorId);
        }

        public async Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync()
        {
            if (_reportService == null)
                throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR, "Report service not configured");

            return await _reportService.GetGroupedReportsAsync();
        }

        public Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync()
            => GetGroupedReportsAsync();

        public async Task<ApiResponse<ModeratorReportListResponse>> GetAllReportsAsync(int page = 1, int pageSize = 10, string? search = null, string? typeFilter = null, string? statusFilter = null)
        {
            var query = _context.Reports
                .Include(r => r.Reporter)
                .AsQueryable();

            // Filter by type
            if (!string.IsNullOrWhiteSpace(typeFilter))
            {
                query = query.Where(r => r.TargetType == typeFilter);
            }

            // Filter by status
            if (!string.IsNullOrWhiteSpace(statusFilter))
            {
                query = query.Where(r => r.Status == statusFilter);
            }

            // Search
            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(r =>
                    (r.Reason != null && r.Reason.Contains(search)) ||
                    (r.DescriptionTemp != null && r.DescriptionTemp.Contains(search)) ||
                    (r.Reporter != null && r.Reporter.Username != null && r.Reporter.Username.Contains(search))
                );
            }

            var total = await query.CountAsync();

            var reports = await query
                .OrderByDescending(r => r.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(r => new ModeratorReportItem
                {
                    Id = r.Id,
                    TargetType = r.TargetType ?? "RECIPE",
                    TargetId = r.TargetId,
                    ReporterUsername = r.Reporter != null ? r.Reporter.Username : null,
                    Reason = r.Reason ?? "",
                    DescriptionTemp = r.DescriptionTemp,
                    Status = r.Status ?? "PENDING",
                    CreatedAt = r.CreatedAt ?? DateTime.Now
                })
                .ToListAsync();

            // Get target names - use database first, then fallback to snapshot in DescriptionTemp
            foreach (var report in reports)
            {
                if (report.TargetType == "RECIPE")
                {
                    var recipe = await _context.Recipes.FindAsync(report.TargetId);
                    if (recipe != null)
                    {
                        report.TargetName = recipe.Title;
                    }
                    else
                    {
                        // Fallback to snapshot in DescriptionTemp
                        report.TargetName = ExtractTargetNameFromSnapshot(report.DescriptionTemp, "title", "Công thức đã xóa");
                    }
                }
                else if (report.TargetType == "COMMENT")
                {
                    var comment = await _context.Comments.FindAsync(report.TargetId);
                    if (comment != null)
                    {
                        report.RecipeId = comment.RecipeId;
                        report.TargetName = comment.Content is string content ? content.Substring(0, Math.Min(50, content.Length)) : "Bình luận";
                    }
                    else
                    {
                        // Fallback to snapshot in DescriptionTemp
                        report.TargetName = ExtractTargetNameFromSnapshot(report.DescriptionTemp, "content", "Bình luận đã xóa");
                    }
                }
                else if (report.TargetType == "USER")
                {
                    var user = await _context.Users.FindAsync(report.TargetId);
                    if (user != null)
                    {
                        report.TargetName = user.Username;
                    }
                    else
                    {
                        // Fallback to snapshot in DescriptionTemp
                        report.TargetName = ExtractTargetNameFromSnapshot(report.DescriptionTemp, "username", "Người dùng đã xóa");
                    }
                }
            }

            var response = new ModeratorReportListResponse
            {
                Reports = reports,
                Total = total,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<ModeratorReportListResponse>.Success(response);
        }

        // ------------------------
        // COMMENTS
        // ------------------------
        public async Task<ApiResponse<object>> DeleteCommentAsync(int commentId, int moderatorId)
        {
            var comment = await _context.Comments.Include(c => c.User).FirstOrDefaultAsync(c => c.Id == commentId);
            if (comment == null) throw new AppException(ErrorCode.COMMENT_NOT_FOUND);

            // Try to notify the comment author before deleting (best-effort)
            try
            {
                var message = "Bình luận của bạn đã bị xóa bởi quản trị viên/moderator.";
                await _notificationEventService.NotifyUserOfReportOutcomeAsync(comment.UserId, 0, message);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] Moderator delete comment {commentId} notify failed: {ex.Message}");
            }

            _context.Comments.Remove(comment);
            await _context.SaveChangesAsync();

            // Log moderator activity
            try
            {
                var log = new UserActivityLog
                {
                    UserId = comment.UserId,
                    ActivityType = "MODERATOR_DELETE_COMMENT",
                    PointsChanged = 0,
                    Description = $"Moderator {moderatorId} deleted comment {commentId}",
                    CreatedAt = DateTime.Now
                };
                _context.UserActivityLogs.Add(log);
                await _context.SaveChangesAsync();
            }
            catch { /* swallow logging errors */ }

            return ApiResponse<object>.Success(new { message = "Đã xóa bình luận" });
        }

        // ------------------------
        // NOTIFICATIONS
        // ------------------------
        public async Task<ApiResponse<object>> SendNotificationAsync(int userId, int moderatorId, string message)
        {
            // Create activity log
            try
            {
                var log = new UserActivityLog
                {
                    UserId = userId,
                    ActivityType = "NOTIFICATION",
                    PointsChanged = 0,
                    Description = $"From moderator {moderatorId}: {message}",
                    CreatedAt = DateTime.Now
                };
                _context.UserActivityLogs.Add(log);
                await _context.SaveChangesAsync();
            }
            catch { /* ignore logging failures */ }

            // Send real notification via NotificationEventService so user sees it in UI
            try
            {
                await _notificationEventService.NotifyUserOfReportOutcomeAsync(userId, 0, message);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] SendNotificationAsync failed: {ex.Message}");
            }

            return ApiResponse<object>.Success(new { message = "Đã gửi thông báo" });
        }

        // ------------------------
        // STATISTICS
        // ------------------------
        public async Task<ApiResponse<ReportStatisticsResponse>> GetReportStatisticsAsync()
        {
            var stats = await _context.Reports
                .GroupBy(r => r.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            var response = new ReportStatisticsResponse();
            foreach (var s in stats)
            {
                switch (s.Status)
                {
                    case "PENDING": response.Pending = s.Count; break;
                    case "REVIEWING": response.Reviewing = s.Count; break;
                    case "RESOLVED": response.Resolved = s.Count; break;
                    case "REJECTED": response.Rejected = s.Count; break;
                }
            }

            return ApiResponse<ReportStatisticsResponse>.Success(response);
        }

        public async Task<ApiResponse<ModeratorDashboardResponse>> GetDashboardStatisticsAsync(string? dateFilter = "today", int? moderatorId = null)
        {
            try
            {
                var response = new ModeratorDashboardResponse();
                DateTime startDate;
                
                switch (dateFilter?.ToLower())
                {
                    case "month":
                        startDate = new DateTime(DateTime.Now.Year, DateTime.Now.Month, 1).Date;
                        break;
                    case "year":
                        startDate = new DateTime(DateTime.Now.Year, 1, 1).Date;
                        break;
                    default: // "today" or "week"
                        startDate = DateTime.Now.AddDays(-6).Date;
                        break;
                }

                if (moderatorId.HasValue)
                {
                    var modId = moderatorId.Value;

                    // Personalized recipe stats from Approvals
                    var modApprovalsQuery = _context.Approvals.Where(a => a.ModeratorId == modId && a.CreatedAt >= startDate);
                    response.ApprovedRecipes = await modApprovalsQuery.CountAsync(a => a.Action == "APPROVED");
                    response.RejectedRecipes = await modApprovalsQuery.CountAsync(a => a.Action == "REJECTED");
                    response.PendingRecipes = await _context.Recipes.CountAsync(r => r.Status == "PENDING"); // Pending is always global

                    // Personalized report stats from Reports
                    var modHandledReportsQuery = _context.Reports.Where(r => r.HandledBy == modId && r.HandledAt.HasValue && r.HandledAt.Value.Date >= startDate);
                    response.TotalReports = await modHandledReportsQuery.CountAsync();

                    // Personalized daily reports (items handled per day/month)
                    var dailyHandledReportsDict = await modHandledReportsQuery
                        .GroupBy(r => r.HandledAt!.Value.Date)
                        .ToDictionaryAsync(g => g.Key, g => g.Count());
                    response.DailyReports = GenerateDateSeries(startDate, dateFilter, dailyHandledReportsDict);
                    
                    var statusActions = await modApprovalsQuery.Select(a => a.Action).ToListAsync();
                    var statusDict = statusActions.GroupBy(s => s).ToDictionary(g => g.Key, g => g.Count());
                    response.RecipeStatusDistribution = new List<RecipeStatusData>
                    {
                        new RecipeStatusData { Status = "APPROVED", Count = statusDict.GetValueOrDefault("APPROVED", 0) },
                        new RecipeStatusData { Status = "REJECTED", Count = statusDict.GetValueOrDefault("REJECTED", 0) },
                        new RecipeStatusData { Status = "HIDDEN", Count = statusDict.GetValueOrDefault("HIDDEN", 0) }
                    };

                    var reportTypes = await modHandledReportsQuery.Select(r => r.TargetType ?? "RECIPE").ToListAsync();
                    var typeDict = reportTypes.GroupBy(t => t).ToDictionary(g => g.Key, g => g.Count());
                    response.ReportTypeDistribution = new List<ReportTypeData>
                    {
                        new ReportTypeData { Type = "Bài viết", Count = typeDict.GetValueOrDefault("RECIPE", 0) },
                        new ReportTypeData { Type = "Bình luận", Count = typeDict.GetValueOrDefault("COMMENT", 0) },
                        new ReportTypeData { Type = "Tài khoản", Count = typeDict.GetValueOrDefault("USER", 0) }
                    };
                    
                    response.TopViolators = new List<TopViolatorData>();
                    response.TopTrustScores = new List<TopTrustScoreData>();
                }
                else
                {
                    // --- GLOBAL STATS (Original Logic) ---
                    response.TotalReports = await _context.Reports.Where(r => r.CreatedAt.HasValue && r.CreatedAt.Value.Date >= startDate).CountAsync();
                    response.ApprovedRecipes = await _context.Recipes.CountAsync(r => r.Status == "APPROVED");
                    response.PendingRecipes = await _context.Recipes.CountAsync(r => r.Status == "PENDING");
                    response.RejectedRecipes = await _context.Recipes.CountAsync(r => r.Status == "REJECTED");

                    var allReports = await _context.Reports.Where(r => r.CreatedAt.HasValue && r.CreatedAt.Value.Date >= startDate).Select(r => r.CreatedAt!.Value.Date).ToListAsync();
                    var dailyReportsDict = allReports.GroupBy(d => d).ToDictionary(g => g.Key, g => g.Count());
                    response.DailyReports = GenerateDateSeries(startDate, dateFilter, dailyReportsDict);

                    var allRecipes = await _context.Recipes.Where(r => r.Status == "APPROVED" || r.Status == "PENDING" || r.Status == "REJECTED").Select(r => r.Status ?? "UNKNOWN").ToListAsync();
                    var statusDict = allRecipes.GroupBy(s => s).ToDictionary(g => g.Key, g => g.Count());
                    response.RecipeStatusDistribution = statusDict.Select(kvp => new RecipeStatusData { Status = kvp.Key, Count = kvp.Value }).ToList();

                    var reportTypes = await _context.Reports.Where(r => r.CreatedAt.HasValue && r.CreatedAt.Value.Date >= startDate).Select(r => r.TargetType ?? "RECIPE").ToListAsync();
                    var typeDict = reportTypes.GroupBy(t => t).ToDictionary(g => g.Key, g => g.Count());
                    response.ReportTypeDistribution = typeDict.Select(kvp => new ReportTypeData { Type = kvp.Key, Count = kvp.Value }).ToList();

                    var userViolations = await _context.Reports.Where(r => r.TargetType == "USER" && r.CreatedAt.HasValue && r.CreatedAt.Value.Date >= startDate).GroupBy(r => r.TargetId).Select(g => new { UserId = g.Key, Count = g.Count() }).OrderByDescending(x => x.Count).Take(5).ToListAsync();
                    var topViolators = new List<TopViolatorData>();
                    foreach (var v in userViolations)
                    {
                        var user = await _context.Users.FindAsync(v.UserId);
                        if (user != null) { topViolators.Add(new TopViolatorData { Username = "@" + (user.Username ?? "user"), ViolationCount = v.Count }); }
                    }
                    response.TopViolators = topViolators;

                    var userStats = await _context.Recipes.Where(r => r.Status == "APPROVED").GroupBy(r => r.AuthorId).Select(g => new { UserId = g.Key, ApprovedCount = g.Count() }).ToListAsync();
                    var topTrustScores = new List<TopTrustScoreData>();
                    foreach (var u in userStats.OrderByDescending(x => x.ApprovedCount).Take(10))
                    {
                        var user = await _context.Users.FindAsync(u.UserId);
                        if (user != null)
                        {
                            var reportCount = await _context.Reports.CountAsync(r => r.TargetType == "USER" && r.TargetId == u.UserId);
                            var trustScore = Math.Min(100, Math.Max(0, 70 + (u.ApprovedCount * 2) - (reportCount * 5)));
                            topTrustScores.Add(new TopTrustScoreData { Username = "@" + (user.Username ?? "user"), TrustScore = trustScore });
                        }
                    }
                    response.TopTrustScores = topTrustScores.OrderByDescending(t => t.TrustScore).Take(5).ToList();
                }

                return ApiResponse<ModeratorDashboardResponse>.Success(response);
            }
            catch (Exception ex)
            {
                throw new Exception($"Error in GetDashboardStatisticsAsync: {ex.Message}", ex);
            }
        }
        
        // This private helper is needed by the new logic
        private List<DailyReportData> GenerateDateSeries(DateTime startDate, string? dateFilter, Dictionary<DateTime, int> data)
        {
            var series = new List<DailyReportData>();
            
            if (dateFilter?.ToLower() == "year")
            {
                for (int month = 1; month <= DateTime.Now.Month; month++)
                {
                    var monthStart = new DateTime(DateTime.Now.Year, month, 1);
                    var monthEnd = month == DateTime.Now.Month 
                        ? DateTime.Now.Date 
                        : new DateTime(DateTime.Now.Year, month, DateTime.DaysInMonth(DateTime.Now.Year, month));
                    var count = data.Keys
                        .Where(d => d >= monthStart && d <= monthEnd)
                        .Sum(d => data.GetValueOrDefault(d, 0));
                    series.Add(new DailyReportData { Date = monthStart.ToString("yyyy-MM"), Count = count });
                }
            }
            else if (dateFilter?.ToLower() == "month")
            {
                int daysInMonth = DateTime.Now.Day;
                for (int i = 0; i < daysInMonth; i++)
                {
                    var date = startDate.AddDays(i);
                    series.Add(new DailyReportData { Date = date.ToString("yyyy-MM-dd"), Count = data.GetValueOrDefault(date, 0) });
                }
            }
            else // "today" or "week"
            {
                for (int i = 0; i < 7; i++)
                {
                    var date = startDate.AddDays(i);
                     series.Add(new DailyReportData { Date = date.ToString("yyyy-MM-dd"), Count = data.GetValueOrDefault(date, 0) });
                }
            }
            return series;
        }


        public async Task<ApiResponse<object>> BanUserAsync(int userId, int moderatorId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            user.Status = "BANNED";
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Success(new { message = "Đã cấm tài khoản" });
        }

        // Helper method to extract target name from snapshot in DescriptionTemp
        private string ExtractTargetNameFromSnapshot(string? descriptionTemp, string propertyName, string fallback)
        {
            if (string.IsNullOrEmpty(descriptionTemp))
                return fallback;

            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(descriptionTemp);
                if (doc.RootElement.TryGetProperty(propertyName, out var property) && property.ValueKind == System.Text.Json.JsonValueKind.String)
                {
                    var value = property.GetString();
                    if (!string.IsNullOrEmpty(value))
                    {
                        // For content/comments, truncate if too long
                        if (propertyName == "content" && value.Length > 50)
                        {
                            return value.Substring(0, 50) + "...";
                        }
                        return value;
                    }
                }
            }
            catch
            {
                // Ignore parsing errors - snapshot is best-effort
            }

            return fallback;
        }
    }
}
