using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;


using CookingCommunity.Data;
namespace CookingCommunity.Repositories
{
    public class AdminStatsRepository : IAdminStatsRepository
    {
        private readonly CookingCommunityContext _context;

        public AdminStatsRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<AdminStatsOverviewDto> GetOverviewAsync()
        {
            var totalUsers = await _context.Users.CountAsync(u => u.Status == "ACTIVE");
            var approvedRecipes = await _context.Recipes.CountAsync(r => r.Status == "APPROVED");
            var pendingRecipes = await _context.Recipes.CountAsync(r => r.Status == "PENDING");
            var totalFavorites = await _context.Favorites.CountAsync();
            var pendingReports = await _context.Reports.CountAsync(r => r.Status == "PENDING");

            return new AdminStatsOverviewDto
            {
                TotalUsers = totalUsers,
                TotalApprovedRecipes = approvedRecipes,
                TotalPendingRecipes = pendingRecipes,
                TotalFavorites = totalFavorites,
                PendingReports = pendingReports
            };
        }

        public async Task<List<GrowthStatsItemDto>> GetGrowthStatsAsync(int days)
        {
            days = Math.Max(1, Math.Min(days, 60));

            var endDate = DateTime.Today.AddDays(1); // đến hết hôm nay
            var startDate = endDate.AddDays(-days);

            // Lấy user theo ngày
            var userGrowth = await _context.Users
                .Where(u => u.CreatedAt >= startDate && u.CreatedAt < endDate)
                .GroupBy(u => u.CreatedAt.Value.Date) // .Date để lấy phần ngày
                .Select(g => new
                {
                    Date = g.Key,
                    NewUsers = g.Count()
                })
                .ToListAsync();

            // Lấy recipe theo ngày (APPROVED)
            var recipeGrowth = await _context.Recipes
                .Where(r => r.CreatedAt >= startDate && r.CreatedAt < endDate && r.Status == "APPROVED")
                .GroupBy(r => r.CreatedAt.Value.Date)
                .Select(g => new
                {
                    Date = g.Key,
                    NewRecipes = g.Count()
                })
                .ToListAsync();

            // Tạo danh sách đầy đủ các ngày
            var allDates = Enumerable.Range(0, days)
                .Select(i => startDate.AddDays(i).Date)
                .ToList();

            // Gộp dữ liệu
            var result = allDates.Select(date =>
            {
                var userCount = userGrowth.FirstOrDefault(x => x.Date == date)?.NewUsers ?? 0;
                var recipeCount = recipeGrowth.FirstOrDefault(x => x.Date == date)?.NewRecipes ?? 0;

                return new GrowthStatsItemDto
                {
                    Date = date.ToString("yyyy-MM-dd"),  // ← string, không lỗi
                    NewUsers = userCount,
                    NewRecipes = recipeCount
                };
            }).ToList();

            return result;
        }
        public async Task<List<TopChefDto>> GetTopChefsAsync(int limit)
        {
            var thirtyDaysAgo = DateTime.Now.AddDays(-30);

            return await _context.Users
                .Where(u => u.Status == "ACTIVE" && u.Role.Name != "ADMIN" && u.Role.Name != "MODERATOR")
                .Select(u => new TopChefDto
                {
                    UserId = u.Id,
                    Username = u.Username,
                    AvatarUrl = u.AvatarUrl,
                    FullName = u.FullName ?? u.Username,
                    Level = u.Level,
                    TrustScore = (int)u.TrustScore,
                    RecipeCount = u.Recipes.Count(r => r.Status == "APPROVED" && r.CreatedAt >= thirtyDaysAgo),
                    FavoriteCount = u.Recipes.SelectMany(r => r.Favorites).Count(f => f.CreatedAt >= thirtyDaysAgo)
                })
                .OrderByDescending(x => x.RecipeCount)
                .ThenByDescending(x => x.FavoriteCount)
                .Take(limit)
                .ToListAsync();
        }



        public async Task<KPIStatsResponseDto> GetKPIStatsAsync()
        {
            var today = DateTime.Today;
            var startOfToday = today;

            // CHỈ ĐẾM USER THÔNG THƯỜNG (role_id = 1) → loại admin (3), moderator (2)
            var totalUsersQuery = _context.Users.Where(u => u.RoleId == 1 || u.RoleId == 2);
            var activeUsers = await totalUsersQuery.CountAsync(u => u.Status == "ACTIVE");
            var bannedUsers = await totalUsersQuery.CountAsync(u => u.Status == "BANNED");
            var newUsersToday = await totalUsersQuery.CountAsync(u => u.CreatedAt >= startOfToday);

            // Các số liệu khác giữ nguyên
            var totalRecipes = await _context.Recipes.CountAsync();
            var approved = await _context.Recipes.CountAsync(r => r.Status == "APPROVED");
            var pending = await _context.Recipes.CountAsync(r => r.Status == "PENDING");
            var hidden = await _context.Recipes.CountAsync(r => r.Status == "HIDDEN");
            var rejected = await _context.Recipes.CountAsync(r => r.Status == "REJECTED");
            var newRecipesToday = await _context.Recipes.CountAsync(r => r.CreatedAt >= startOfToday);

            var totalReports = await _context.Reports.CountAsync();
            var pendingReports = await _context.Reports.CountAsync(r => r.Status == "PENDING");
            var resolvedReports = await _context.Reports.CountAsync(r => r.Status == "RESOLVED");
            var newReportsToday = await _context.Reports.CountAsync(r => r.CreatedAt >= startOfToday);

            var totalComments = await _context.Comments.CountAsync();

            return new KPIStatsResponseDto
            {
                TotalUsers = activeUsers + bannedUsers,     // Giờ chỉ có USER thật
                ActiveUsers = activeUsers,
                BannedUsers = bannedUsers,
                NewUsersToday = newUsersToday,

                TotalRecipes = totalRecipes,
                ApprovedRecipes = approved,
                PendingRecipes = pending,
                RejectedRecipes = rejected,
                HiddenRecipes = hidden,

                TotalReports = totalReports,
                PendingReports = pendingReports,
                ResolvedReports = resolvedReports,
                RejectedReports = totalReports - pendingReports - resolvedReports,

                TotalComments = totalComments,
                NewRecipesToday = newRecipesToday,
                NewReportsToday = newReportsToday
            };
        }
        public async Task<List<UserGrowthItemDto>> GetUserGrowthAsync(int months)
        {
            var end = DateTime.Today.AddDays(1);
            var start = end.AddMonths(-months);

            var raw = await _context.Users
                .Where(u => u.CreatedAt >= start && u.CreatedAt < end)
                .GroupBy(u => new { Year = u.CreatedAt!.Value.Year, Month = u.CreatedAt!.Value.Month })
                .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
                .ToListAsync();

            var result = new List<UserGrowthItemDto>();
            for (int i = months - 1; i >= 0; i--)
            {
                var d = end.AddMonths(-i);
                var key = $"{d:MM/yyyy}";
                var item = raw.FirstOrDefault(x => x.Month == d.Month && x.Year == d.Year);
                result.Add(new UserGrowthItemDto { Month = key, Count = item?.Count ?? 0 });
            }
            return result;
        }

        public async Task<List<UserGrowthItemDto>> GetRecipeGrowthAsync(int months)
        {
            var end = DateTime.Today.AddDays(1);
            var start = end.AddMonths(-months);

            var raw = await _context.Recipes
                .Where(r => r.CreatedAt >= start && r.CreatedAt < end && r.Status == "APPROVED")
                .GroupBy(r => new { Year = r.CreatedAt!.Value.Year, Month = r.CreatedAt!.Value.Month })
                .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
                .ToListAsync();

            var result = new List<UserGrowthItemDto>();
            for (int i = months - 1; i >= 0; i--)
            {
                var d = end.AddMonths(-i);
                var key = $"{d:MM/yyyy}";
                var item = raw.FirstOrDefault(x => x.Month == d.Month && x.Year == d.Year);
                result.Add(new UserGrowthItemDto { Month = key, Count = item?.Count ?? 0 });
            }
            return result;
        }
public async Task<List<ReportStatsItemDto>> GetReportStatsByRangeAsync(DateTime from, DateTime to)
{
    var rawData = await _context.Reports
        .Where(r => r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
        .GroupBy(r => new { Year = r.CreatedAt.Value.Year, Month = r.CreatedAt.Value.Month })
        .Select(g => new
        {
            g.Key.Year,
            g.Key.Month,
            Pending = g.Count(x => x.Status == "PENDING"),
            Reviewing = g.Count(x => x.Status == "REVIEWING"),
            Resolved = g.Count(x => x.Status == "RESOLVED"),
            Rejected = g.Count(x => x.Status == "REJECTED")
        })
        .OrderBy(x => x.Year).ThenBy(x => x.Month)
        .ToListAsync();

    // Tạo đủ các tháng trong khoảng
    var result = new List<ReportStatsItemDto>();
    var current = new DateTime(from.Year, from.Month, 1);
    var end = new DateTime(to.Year, to.Month, 1);

    while (current <= end)
    {
        var key = $"{current.Month:00}/{current.Year}";
        var item = rawData.FirstOrDefault(x => x.Month == current.Month && x.Year == current.Year);

        result.Add(new ReportStatsItemDto
        {
            Month = key,
            Pending = item?.Pending ?? 0,
            Reviewing = item?.Reviewing ?? 0,
            Resolved = item?.Resolved ?? 0,
            Rejected = item?.Rejected ?? 0
        });

        current = current.AddMonths(1);
    }

    return result;
}
        public async Task<List<CategoryDistributionItemDto>> GetCategoryDistributionAsync()
        {
            return await _context.Recipes
                .Where(r => r.Status == "APPROVED" ||
                            r.Status == "PENDING" ||
                            r.Status == "HIDDEN")           // CHỈ LẤY 3 LOẠI NÀY
                .Where(r => r.Categories.Any())                // Có ít nhất 1 category
                .SelectMany(r => r.Categories)
                .GroupBy(c => c.Name)
                .Select(g => new CategoryDistributionItemDto
                {
                    Name = g.Key ?? "Không phân loại",
                    Count = g.Count()
                })
                .OrderByDescending(x => x.Count)
                .Take(10)
                .ToListAsync();
        }
        public async Task<List<TopReportedUserDto>> GetTopReportedUsersAsync(int limit)
        {
            var userReports = _context.Reports
                .Where(r => r.TargetType == "USER")
                .GroupBy(r => r.TargetId)
                .Select(g => new { UserId = g.Key, Count = g.Count() });

            var commentReports = _context.Reports
                .Where(r => r.TargetType == "COMMENT")
                .Join(_context.Comments,
                    r => r.TargetId,
                    c => c.Id,
                    (r, c) => new { c.UserId })
                .GroupBy(x => x.UserId)
                .Select(g => new { UserId = g.Key, Count = g.Count() });

            var recipeReports = _context.Reports
                .Where(r => r.TargetType == "RECIPE")
                .Join(_context.Recipes,
                    r => r.TargetId,
                    rc => rc.Id,
                    (r, rc) => new { rc.AuthorId })
                .GroupBy(x => x.AuthorId)
                .Select(g => new { UserId = g.Key, Count = g.Count() });

            // gộp tất cả report theo UserId
            var totalReports = userReports
                .Concat(commentReports)
                .Concat(recipeReports)
                .GroupBy(x => x.UserId)
                .Select(g => new { UserId = g.Key, Count = g.Sum(x => x.Count) })
                .OrderByDescending(x => x.Count)
                .Take(limit);

            return await totalReports
                .Join(_context.Users,
                    r => r.UserId,
                    u => u.Id,
                    (r, u) => new TopReportedUserDto
                    {
                        UserId = u.Id,
                        Username = u.Username,
                        FullName = u.FullName ?? u.Username,
                        ReportCount = r.Count,
                        Status = u.Status
                    })
                .ToListAsync();
        }

        public async Task<List<TopRecipeDto>> GetTopRecipesAsync(int limit)
        {
            var thirtyDaysAgo = DateTime.Now.AddDays(-30);

            return await _context.Recipes
                .Where(r => r.Status == "APPROVED" && r.CreatedAt >= thirtyDaysAgo)
                .Select(r => new
                {
                    r.Id,
                    r.Title,
                    LikeCount = r.Favorites.Count,
                    ReportCount = _context.Reports.Count(rep => rep.TargetType == "RECIPE" && rep.TargetId == r.Id),
                    AuthorUsername = r.Author.Username
                })
                .OrderByDescending(x => x.LikeCount)
                .Take(limit)
                .Select(x => new TopRecipeDto
                {
                    Id = x.Id,
                    Title = x.Title,
                    ViewCount = 0, // Không có ViewCount → tạm để 0 hoặc bạn thêm sau
                    LikeCount = x.LikeCount,
                    ReportCount = x.ReportCount,
                    AuthorUsername = x.AuthorUsername
                })
                .ToListAsync();
        }

        public async Task<List<LatestUserDto>> GetLatestUsersAsync(int limit)
        {
            return await _context.Users
                .Where(u => u.Status == "ACTIVE")
                .OrderByDescending(u => u.CreatedAt)
                .Take(limit)
                .Select(u => new LatestUserDto
                {
                    Id = u.Id,
                    Username = u.Username,
                    FullName = u.FullName ?? u.Username,
                    CreatedAt = u.CreatedAt.Value,
                    Status = u.Status
                })
                .ToListAsync();
        }

        public async Task<List<LatestRecipeDto>> GetLatestRecipesAsync(int limit)
        {
            return await _context.Recipes
                .Where(r => r.Status != "DRAFT" && r.CreatedAt != null)
                .OrderByDescending(r => r.CreatedAt)
                .Take(limit)
                .Select(r => new LatestRecipeDto
                {
                    Id = r.Id,
                    Title = r.Title,
                    AuthorUsername = r.Author.Username,
                    CreatedAt = r.CreatedAt.Value,
                    Status = r.Status ?? "UNKNOWN"
                })
                .ToListAsync();
        }

        public async Task<List<AdminAlertDto>> GetSystemAlertsAsync()
        {
            var adminRoleIds = new[] { 2, 3 }; // Moderator + Admin

            // LẤY DỮ LIỆU THÔ TỪ DB (chỉ dùng các phép toán EF Core hiểu)
            var rawAlerts = await _context.Notifications
                .Where(n =>
                    adminRoleIds.Contains(n.UserId) &&
                    (n.IsRead == null || n.IsRead == false) && // ← SỬA LỖI GetValueOrDefault
                    n.Type != null &&
                    (n.Type == "RECIPE_PENDING" ||
                     n.Type == "REPORT_PENDING" ||
                     n.Type == "SYSTEM_ALERT")
                )
                .GroupBy(n => new { n.Type, n.Message })
                .Select(g => new
                {
                    Type = g.Key.Type,
                    Message = g.Key.Message,
                    Count = g.Count()
                })
                .OrderByDescending(x => x.Count)
                .Take(10)
                .ToListAsync();

            // CHUYỂN ĐỔI Ở MEMORY (C#) → AN TOÀN, KHÔNG BỊ LỖI EF CORE
            var alerts = rawAlerts.Select(x => new AdminAlertDto
            {
                Type = x.Type == "RECIPE_PENDING" || x.Type == "REPORT_PENDING" ? "danger" : "warning",
                Title = x.Type switch
                {
                    "RECIPE_PENDING" => "Công thức chờ duyệt",
                    "REPORT_PENDING" => "Báo cáo cần xử lý",
                    "SYSTEM_ALERT" => "Cảnh báo hệ thống",
                    _ => "Thông báo"
                },
                Message = x.Message,
                Count = x.Count
            }).ToList();

            return alerts;
        }

        /// <summary>
        /// HÀM DUY NHẤT – GỘP TẤT CẢ FILL MISSING THÁNG/NGÀY
        /// Dùng được cho: GrowthItemDto, ReportByTypeItemDto, ReportStatusItemDto, RecipeApprovalItemDto
        /// </summary>
        private List<T> FillMissingPeriods<T>(
            List<T> data,
            DateTime from,
            DateTime to,
            string dateFormat = "MM/yyyy") // "MM/yyyy" cho tháng, "yyyy-MM-dd" cho ngày
            where T : class, new()
        {
            var result = new List<T>();
            var current = dateFormat.Contains("dd") ? from.Date : new DateTime(from.Year, from.Month, 1);
            var end = dateFormat.Contains("dd") ? to.Date : new DateTime(to.Year, to.Month, 1);

            // Tạo dictionary để tra cứu nhanh
            var dict = data.ToDictionary(
                item => (string?)typeof(T).GetProperty("Date")?.GetValue(item) ?? "",
                item => item
            );

            while (current <= end)
            {
                var dateKey = current.ToString(dateFormat);
                T item;

                if (dict.TryGetValue(dateKey, out var existing))
                {
                    item = existing;
                }
                else
                {
                    item = new T();
                    typeof(T).GetProperty("Date")?.SetValue(item, dateKey);

                    // Tự động set tất cả các field int về 0
                    foreach (var prop in typeof(T).GetProperties())
                    {
                        if (prop.Name != "Date" && prop.PropertyType == typeof(int))
                        {
                            prop.SetValue(item, 0);
                        }
                    }
                }

                result.Add(item);
                current = dateFormat.Contains("dd") ? current.AddDays(1) : current.AddMonths(1);
            }

            return result;
        }
        public async Task<CustomRangeStatsResponseDto> GetCustomRangeStatsAsync(DateTime from, DateTime to)
        {
            var isMonthly = (to - from).Days > 60;

            // === USER GROWTH ===
            List<GrowthItemDto> userGrowth;
            if (isMonthly)
            {
                var raw = await _context.Users
                    .Where(u => u.CreatedAt >= from && u.CreatedAt < to && u.CreatedAt != null)
                    .GroupBy(u => new { u.CreatedAt.Value.Year, u.CreatedAt.Value.Month })
                    .Select(g => new
                    {
                        g.Key.Year,
                        g.Key.Month,
                        Count = g.Count()
                    })
                    .ToListAsync();

                userGrowth = raw.Select(x => new GrowthItemDto
                {
                    Date = $"{x.Month:00}/{x.Year}",
                    Count = x.Count
                }).OrderBy(x => x.Date).ToList();

                // ✅ GỌI FILL Ở ĐÂY
                userGrowth = FillMissingPeriods(userGrowth, from, to);
            }
            else
            {
                var raw = await _context.Users
                    .Where(u => u.CreatedAt >= from && u.CreatedAt < to && u.CreatedAt != null)
                    .GroupBy(u => u.CreatedAt.Value.Date)
                    .Select(g => new
                    {
                        Date = g.Key,
                        Count = g.Count()
                    })
                    .ToListAsync();

                userGrowth = raw.Select(x => new GrowthItemDto
                {
                    Date = x.Date.ToString("yyyy-MM-dd"),
                    Count = x.Count
                }).OrderBy(x => x.Date).ToList();
            }

            // === RECIPE GROWTH ===
            List<GrowthItemDto> recipeGrowth;
            if (isMonthly)
            {
                var raw = await _context.Recipes
                    .Where(r => r.Status == "APPROVED" && r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new
                    {
                        g.Key.Year,
                        g.Key.Month,
                        Count = g.Count()
                    })
                    .ToListAsync();

                recipeGrowth = raw.Select(x => new GrowthItemDto
                {
                    Date = $"{x.Month:00}/{x.Year}",
                    Count = x.Count
                }).OrderBy(x => x.Date).ToList();

                // ✅ GỌI FILL Ở ĐÂY
                recipeGrowth = FillMissingPeriods(recipeGrowth, from, to);
            }
            else
            {
                var raw = await _context.Recipes
                    .Where(r => r.Status == "APPROVED" && r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new
                    {
                        Date = g.Key,
                        Count = g.Count()
                    })
                    .ToListAsync();

                recipeGrowth = raw.Select(x => new GrowthItemDto
                {
                    Date = x.Date.ToString("yyyy-MM-dd"),
                    Count = x.Count
                }).OrderBy(x => x.Date).ToList();
            }

            // === REPORTS BY TYPE ===
            List<ReportByTypeItemDto> reportByType;
            if (isMonthly)
            {
                var raw = await _context.Reports
                    .Where(r => r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new
                    {
                        g.Key.Year,
                        g.Key.Month,
                        UserReports = g.Count(x => x.TargetType == "USER"),
                        RecipeReports = g.Count(x => x.TargetType == "RECIPE"),
                        CommentReports = g.Count(x => x.TargetType == "COMMENT")
                    })
                    .ToListAsync();

                reportByType = raw.Select(x => new ReportByTypeItemDto
                {
                    Date = $"{x.Month:00}/{x.Year}",
                    UserReports = x.UserReports,
                    RecipeReports = x.RecipeReports,
                    CommentReports = x.CommentReports
                }).OrderBy(x => x.Date).ToList();

                reportByType = FillMissingPeriods(reportByType, from, to);
            }
            else
            {
                var raw = await _context.Reports
                    .Where(r => r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new
                    {
                        Date = g.Key,
                        UserReports = g.Count(x => x.TargetType == "USER"),
                        RecipeReports = g.Count(x => x.TargetType == "RECIPE"),
                        CommentReports = g.Count(x => x.TargetType == "COMMENT")
                    })
                    .ToListAsync();

                reportByType = raw.Select(x => new ReportByTypeItemDto
                {
                    Date = x.Date.ToString("yyyy-MM-dd"),
                    UserReports = x.UserReports,
                    RecipeReports = x.RecipeReports,
                    CommentReports = x.CommentReports
                }).OrderBy(x => x.Date).ToList();
            }

            // === RECIPE APPROVALS + PENDING (SIÊU ĐẸP NHƯ FILAMENT) ===
            List<RecipeApprovalItemDto> approvalStats;

            if (isMonthly)
            {
                var approved = await _context.Recipes
                    .Where(r => r.Status == "APPROVED" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
                    .ToListAsync();

                var rejected = await _context.Recipes
                    .Where(r => r.Status == "REJECTED" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
                    .ToListAsync();

                var pending = await _context.Recipes
                    .Where(r => r.Status == "PENDING" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
                    .ToListAsync();

                var allMonths = approved.Select(x => new { x.Year, x.Month })
                                        .Union(rejected.Select(x => new { x.Year, x.Month }))
                                        .Union(pending.Select(x => new { x.Year, x.Month }))
                                        .Distinct()
                                        .OrderBy(x => x.Year).ThenBy(x => x.Month)
                                        .ToList();
                // Tạo đủ các tháng trong khoảng từ - to
                var result = new List<RecipeApprovalItemDto>();
                var current = new DateTime(from.Year, from.Month, 1);
                var end = new DateTime(to.Year, to.Month, 1);

                while (current <= end)
                {
                    var dateStr = $"{current.Month:00}/{current.Year}";

                    var app = approved.FirstOrDefault(x => x.Year == current.Year && x.Month == current.Month);
                    var rej = rejected.FirstOrDefault(x => x.Year == current.Year && x.Month == current.Month);
                    var pen = pending.FirstOrDefault(x => x.Year == current.Year && x.Month == current.Month);

                    result.Add(new RecipeApprovalItemDto
                    {
                        Date = dateStr,
                        Approved = app?.Count ?? 0,
                        Rejected = rej?.Count ?? 0,
                        Pending = pen?.Count ?? 0
                    });

                    current = current.AddMonths(1);
                }

                approvalStats = result;
            }
            else
            {
                var approved = await _context.Recipes
                    .Where(r => r.Status == "APPROVED" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new { Date = g.Key, Count = g.Count() })
                    .ToListAsync();

                var rejected = await _context.Recipes
                    .Where(r => r.Status == "REJECTED" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new { Date = g.Key, Count = g.Count() })
                    .ToListAsync();

                var pending = await _context.Recipes
                    .Where(r => r.Status == "PENDING" && r.CreatedAt >= from && r.CreatedAt < to)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new { Date = g.Key, Count = g.Count() })
                    .ToListAsync();

                var allDates = approved.Select(x => x.Date)
                                       .Union(rejected.Select(x => x.Date))
                                       .Union(pending.Select(x => x.Date))
                                       .Distinct()
                                       .OrderBy(x => x)
                                       .ToList();

                approvalStats = allDates.Select(d => new RecipeApprovalItemDto
                {
                    Date = d.ToString("yyyy-MM-dd"),
                    Approved = approved.FirstOrDefault(a => a.Date == d)?.Count ?? 0,
                    Rejected = rejected.FirstOrDefault(r => r.Date == d)?.Count ?? 0,
                    Pending = pending.FirstOrDefault(p => p.Date == d)?.Count ?? 0
                }).ToList();
            }

            List<ReportStatusItemDto> reportStatusByMonth;
            if (isMonthly)
            {
                var raw = await _context.Reports
                    .Where(r => r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => new { r.CreatedAt.Value.Year, r.CreatedAt.Value.Month })
                    .Select(g => new
                    {
                        g.Key.Year,
                        g.Key.Month,
                        Pending = g.Count(x => x.Status == "PENDING"),
                        Reviewing = g.Count(x => x.Status == "REVIEWING"),
                        Resolved = g.Count(x => x.Status == "RESOLVED"),
                        Rejected = g.Count(x => x.Status == "REJECTED")
                    })
                    .ToListAsync();

                reportStatusByMonth = raw.Select(x => new ReportStatusItemDto
                {
                    Date = $"{x.Month:00}/{x.Year}",
                    Pending = x.Pending,
                    Reviewing = x.Reviewing,
                    Resolved = x.Resolved,
                    Rejected = x.Rejected
                }).OrderBy(x => x.Date).ToList();

                // Fill missing months
                reportStatusByMonth = FillMissingPeriods(reportStatusByMonth, from, to);
            }
            else
            {
                // Daily version nếu cần
                var raw = await _context.Reports
                    .Where(r => r.CreatedAt >= from && r.CreatedAt < to && r.CreatedAt != null)
                    .GroupBy(r => r.CreatedAt.Value.Date)
                    .Select(g => new
                    {
                        Date = g.Key,
                        Pending = g.Count(x => x.Status == "PENDING"),
                        Reviewing = g.Count(x => x.Status == "REVIEWING"),
                        Resolved = g.Count(x => x.Status == "RESOLVED"),
                        Rejected = g.Count(x => x.Status == "REJECTED")
                    })
                    .ToListAsync();

                reportStatusByMonth = raw.Select(x => new ReportStatusItemDto
                {
                    Date = x.Date.ToString("yyyy-MM-dd"),
                    Pending = x.Pending,
                    Reviewing = x.Reviewing,
                    Resolved = x.Resolved,
                    Rejected = x.Rejected
                }).OrderBy(x => x.Date).ToList();
            }


            return new CustomRangeStatsResponseDto
            {
                UserGrowth = userGrowth,
                RecipeGrowth = recipeGrowth,
                ReportsByType = reportByType,
                RecipeApprovals = approvalStats,
                ReportStatusByMonth = reportStatusByMonth
            };
        }


    }
}