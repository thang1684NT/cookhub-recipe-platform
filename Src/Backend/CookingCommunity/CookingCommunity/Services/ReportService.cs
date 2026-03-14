using AutoMapper;
using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace CookingCommunity.Services
{
    public class ReportService : IReportService
    {
        private readonly CookingCommunityContext _context;
        private readonly IRecipeRepository _recipeRepo;
        private readonly IReportRepository _reportRepo; // ← ĐÃ CÓ TRONG CONSTRUCTOR NHƯNG CHƯA DÙNG → BÂY GIỜ DÙNG
        private readonly IMapper _mapper;
        private readonly INotificationEventService _notificationEventService;

        public ReportService(
            CookingCommunityContext context,
            IRecipeRepository recipeRepo,
            IMapper mapper,
            IReportRepository reportRepo,
            INotificationEventService notificationEventService)
        {
            _context = context;
            _recipeRepo = recipeRepo;
            _mapper = mapper;
            _reportRepo = reportRepo;
            _notificationEventService = notificationEventService;
        }

        // =========================================================================
        // 1. LẤY DANH SÁCH BÁO CÁO THEO TARGET (RECIPE / USER / COMMENT)
        // =========================================================================
        public async Task<ApiResponse<List<Report>>> GetReportsByTargetAsync(int targetId, string? targetType = null)
        {
            var reports = await _reportRepo.GetReportsByTargetAsync(targetId, targetType);
            return ApiResponse<List<Report>>.Success(reports);
        }

        // =========================================================================
        // 2. BẮT ĐẦU XỬ LÝ BÁO CÁO → CHUYỂN PENDING → REVIEWING (CHO TẤT CẢ LOẠI)
        // =========================================================================
        public async Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId)
        {
            var report = await _context.Reports.FindAsync(reportId);
            if (report == null)
                throw new AppException(ErrorCode.NOT_FOUND, "Báo cáo không tồn tại");

            if (report.Status != "PENDING")
                throw new AppException(ErrorCode.BAD_REQUEST, "Báo cáo đã được xử lý");

            report.Status = "REVIEWING";
            report.HandledBy = moderatorId;
            report.HandledAt = DateTime.Now;

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Success(new { message = "Đã bắt đầu xử lý báo cáo" });
        }

        // =========================================================================
        // 3. XỬ LÝ BÁO CÁO HỢP LỆ → RESOLVED + TRỪ ĐIỂM + ẨN NẾU LÀ RECIPE
        // =========================================================================
        public async Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason)
        {
            var report = await _context.Reports.FindAsync(reportId);
            if (report == null)
                throw new AppException(ErrorCode.NOT_FOUND, "Báo cáo không tồn tại");

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                report.Status = isValid ? "RESOLVED" : "REJECTED";
                report.HandledBy = moderatorId;
                report.HandledReason = reason;
                report.HandledAt = DateTime.Now;

                int? violatorId = null;

                // Nếu báo cáo đúng → trừ 10 điểm + xử lý nội dung
                if (isValid)
                {
                    switch (report.TargetType)
                    {
                        case "RECIPE":
                            violatorId = await _context.Recipes
                                .Where(r => r.Id == report.TargetId)
                                .Select(r => r.AuthorId)
                                .FirstOrDefaultAsync();
                            break;

                        case "COMMENT":
                            // Phải tracking để xóa
                            var comment = await _context.Comments.FirstOrDefaultAsync(c => c.Id == report.TargetId);
                            if (comment != null)
                            {
                                violatorId = comment.UserId;
                                // Gửi thông báo TRƯỚC KHI xóa
                                try
                                {
                                    string outcomeMessage = $"Bình luận của bạn đã bị xóa do vi phạm quy định cộng đồng. Lý do: {reason}";
                                    await _notificationEventService.NotifyUserOfReportOutcomeAsync(violatorId.Value, report.Id, outcomeMessage);
                                }
                                catch (Exception ex)
                                {
                                    // Ghi log nếu gửi noti lỗi, nhưng không dừng toàn bộ tiến trình
                                    Console.WriteLine($"[Notify] Pre-deletion notification for comment {comment.Id} failed: {ex.Message}");
                                }
                                _context.Comments.Remove(comment);
                            }
                            break;

                        case "USER":
                            violatorId = report.TargetId;
                            break;

                        default:
                            violatorId = null;
                            break;
                    }

                    // If we couldn't determine violatorId from the DB, try to read a snapshot in DescriptionTemp
                    if (!violatorId.HasValue && !string.IsNullOrEmpty(report.DescriptionTemp))
                    {
                        try
                        {
                            using var doc = JsonDocument.Parse(report.DescriptionTemp);
                            if (doc.RootElement.TryGetProperty("authorId", out var authorEl) && authorEl.ValueKind == JsonValueKind.Number)
                            {
                                violatorId = authorEl.GetInt32();
                            }
                        }
                        catch
                        {
                            // ignore parse errors - snapshot is best-effort
                        }
                    }

                    // Trừ điểm trust score
                    if (violatorId.HasValue)
                    {
                        await _context.Database.ExecuteSqlRawAsync(
                            "EXEC sp_UpdateTrustScore @UserId = {0}, @PointsChange = -10, @ActivityType = 'REPORT_VIOLATION', @Description = {1}",
                            violatorId.Value,
                            $"Bị báo cáo vi phạm: {report.Reason}"
                        );

                        // Nếu là USER và điểm < -50 → tự động BAN
                        if (report.TargetType == "USER")
                        {
                            var user = await _context.Users.FindAsync(violatorId.Value);
                            if (user != null && user.TrustScore <= -50)
                            {
                                user.Status = "BANNED";
                                _context.Users.Update(user);
                            }
                        }
                    }

                    // Ẩn công thức nếu là RECIPE
                    if (report.TargetType == "RECIPE")
                    {
                        var recipe = await _context.Recipes.FindAsync(report.TargetId);
                        if (recipe != null)
                        {
                            recipe.Status = "REJECTED";
                            recipe.UpdatedAt = DateTime.Now;
                        }
                    }


                    // XÓA BÌNH LUẬN KHI BÁO CÁO COMMENT ĐƯỢC DUYỆT
                    if (report.TargetType == "COMMENT")
                    {
                        var comment = await _context.Comments.FindAsync(report.TargetId);
                        if (comment != null)
                        {
                            _context.Comments.Remove(comment); // ← DÒNG THÊM MỚI
                        }
                    }


                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                // Send notification to the reporter about the resolution
                string resolution = isValid
                    ? "Báo cáo của bạn đã được xác nhận và xử lý. Cảm ơn bạn đã góp phần duy trì cộng đồng."
                    : $"Báo cáo của bạn không được xác nhận là vi phạm. Lý do: {reason}";

                await _notificationEventService.NotifyReportResolvedAsync(report.Id, report.ReporterId, resolution);

                // Send notification to the target user if the report was valid and user is not banned
                if (isValid && violatorId.HasValue)
                {
                    bool shouldNotify = true;

                    // Check if user is banned (only for USER reports)
                    if (report.TargetType == "USER")
                    {
                        var user = await _context.Users.FindAsync(violatorId.Value);
                        if (user != null && user.Status == "BANNED")
                        {
                            shouldNotify = false;
                        }
                    }

                    // Chỉ gửi nếu không phải COMMENT (vì COMMENT đã gửi noti riêng ở trên rồi)
                    if (shouldNotify && report.TargetType != "COMMENT")
                    {
                        string outcomeMessage = report.TargetType switch
                        {
                            "RECIPE" => $"Công thức của bạn đã bị ẩn do vi phạm quy định cộng đồng. Lý do: {report.Reason}",
                            "USER" => $"Tài khoản của bạn đã bị xử phạt do vi phạm quy định cộng đồng. Lý do: {report.Reason}",
                            _ => $"Bạn đã bị xử phạt do vi phạm quy định cộng đồng. Lý do: {report.Reason}"
                        };

                        try
                        {
                            await _notificationEventService.NotifyUserOfReportOutcomeAsync(violatorId.Value, report.Id, outcomeMessage);
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"[Notify] Notification for {report.TargetType} {report.TargetId} failed: {ex.Message}");
                        }
                    }
                }

                return ApiResponse<object>.Success(new
                {
                    message = isValid
                        ? "Đã xử lý báo cáo và áp dụng hình phạt"
                        : "Đã từ chối báo cáo"
                });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR, "Lỗi xử lý báo cáo: " + ex.Message);
            }
        }

        // =========================================================================
        // 4. BỎ QUA BÁO CÁO
        // =========================================================================
        public async Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason)
            => await ResolveReportAsync(reportId, moderatorId, false, reason);

        // =========================================================================
        // 5. DANH SÁCH PENDING + GROUPED → ĐÃ HỖ TRỢ CẢ 3 LOẠI (giữ nguyên, đã đúng)
        // =========================================================================
        public async Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync()
            => await GetPendingReportsInternalAsync();

        public async Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync()
            => await GetPendingReportsInternalAsync();

        private async Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsInternalAsync()
        {
            var grouped = await _context.Reports
                .Where(r => r.Status == "PENDING" || r.Status == "REVIEWING")
                .GroupBy(r => new { r.TargetType, r.TargetId })
                .Select(g => new GroupedReportResponse
                {
                    TargetType = g.Key.TargetType,
                    TargetId = g.Key.TargetId,
                    ReportCount = g.Count(),
                    LastReportedAt = g.Max(r => r.CreatedAt) ?? DateTime.Now,
                    Status = g.Any(r => r.Status == "REVIEWING") ? "REVIEWING" : "PENDING"
                })
                .OrderByDescending(g => g.LastReportedAt)
                .ToListAsync();

            foreach (var item in grouped)
            {
                switch (item.TargetType)
                {
                    case "RECIPE":
                        var recipe = await _context.Recipes.Include(r => r.Author)
                            .FirstOrDefaultAsync(r => r.Id == item.TargetId);
                        item.TargetName = recipe?.Title ?? "Công thức đã xóa";
                        item.AuthorUsername = recipe?.Author?.Username ?? "Không rõ";
                        break;

                    case "USER":
                        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == item.TargetId);
                        item.TargetName = user?.Username ?? "Người dùng đã xóa";
                        item.AuthorUsername = user?.Username ?? "Không rõ";
                        break;

                    case "COMMENT":
                        var comment = await _context.Comments
                            .Include(c => c.User)
                            .Include(c => c.Recipe)
                            .FirstOrDefaultAsync(c => c.Id == item.TargetId);

                        item.TargetName = comment != null
                            ? $"Bình luận: \"{comment.Content?.Truncate(50)}\""
                            : "Bình luận đã xóa";

                        item.AuthorUsername = comment?.User?.Username ?? "Không rõ";
                        break;
                }
            }

            return ApiResponse<List<GroupedReportResponse>>.Success(grouped);
        }

        // =========================================================================
        // 6. LỊCH SỬ ĐÃ XỬ LÝ → CŨNG CẦN SỬA ĐỂ HIỂN THỊ ĐÚNG CHO USER/COMMENT
        // =========================================================================
        public async Task<ApiResponse<PagedResponse<ReportResponse>>> GetProcessedReportsAsync(
            int page, int pageSize, string? search, DateTime? fromDate, DateTime? toDate, string? action)
        {
            // Dùng query chung thay vì chỉ recipe
            var query = _context.Reports
                .Where(r => r.Status == "RESOLVED" || r.Status == "REJECTED");

            if (!string.IsNullOrEmpty(search))
                query = query.Where(r => r.Reason.Contains(search) || r.HandledReason!.Contains(search));

            if (fromDate.HasValue)
                query = query.Where(r => r.HandledAt >= fromDate.Value);

            if (toDate.HasValue)
                query = query.Where(r => r.HandledAt <= toDate.Value);

            var total = await query.CountAsync();

            var reports = await query
                .Include(r => r.Reporter)
                .Include(r => r.HandledByNavigation)
                .OrderByDescending(r => r.HandledAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var dtos = _mapper.Map<List<ReportResponse>>(reports);

            foreach (var dto in dtos)
            {
                var report = reports.First(r => r.Id == dto.Id);

                dto.HandledByUsername = report.HandledByNavigation?.Username;
                dto.TargetType = report.TargetType; // ← THÊM DÒNG NÀY


                switch (report.TargetType)
                {
                    case "RECIPE":
                        var recipe = await _context.Recipes.Include(r => r.Author)
                            .FirstOrDefaultAsync(r => r.Id == report.TargetId);
                        dto.TargetName = recipe?.Title ?? "Công thức đã xóa";
                        dto.AuthorUsername = recipe?.Author?.Username;
                        break;

                    case "USER":
                        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == report.TargetId);
                        dto.TargetName = user?.Username ?? "Người dùng đã xóa";
                        dto.AuthorUsername = user?.Username;
                        break;

                    case "COMMENT":
                        var comment = await _context.Comments
                            .Include(c => c.User)
                            .Include(c => c.Recipe)
                            .FirstOrDefaultAsync(c => c.Id == report.TargetId);
                        dto.TargetName = comment != null
                            ? $"Bình luận trong: {comment.Recipe?.Title}"
                            : "Bình luận đã xóa";
                        dto.AuthorUsername = comment?.User?.Username;
                        break;
                }

                dto.TargetId = report.TargetId;
                dto.HandledAt = report.HandledAt;
            }

            var response = new PagedResponse<ReportResponse>
            {
                Data = dtos,
                Total = total,
                Page = page,
                PageSize = pageSize
            };

            return ApiResponse<PagedResponse<ReportResponse>>.Success(response);
        }

        // Giữ lại hàm cũ nếu frontend vẫn gọi (compatibility)
        public async Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId)
        {
            var result = await GetReportsByTargetAsync(recipeId, "RECIPE");
            var dtos = _mapper.Map<List<ReportResponse>>(result.Data);

            var recipe = await _context.Recipes.Include(r => r.Author)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            foreach (var dto in dtos)
            {
                dto.TargetName = recipe?.Title ?? "Công thức đã xóa";
                dto.AuthorUsername = recipe?.Author?.Username;
            }

            return ApiResponse<List<ReportResponse>>.Success(dtos);
        }


        // =========================================================================
        // 7. LẤY CHI TIẾT BÁO CÁO THEO TARGET (RECIPE / USER / COMMENT) - DÙNG DTO SẠCH
        // =========================================================================
        public async Task<ApiResponse<ReportDetailResponse>> GetReportsByTargetDetailAsync(int targetId, string targetType)
        {
            var reports = await _reportRepo.GetReportsByTargetAsync(targetId, targetType);

            var response = new ReportDetailResponse
            {
                TargetId = targetId,
                TargetType = targetType.ToUpper(),
                TargetName = "Đang tải...",
                TargetDescription = "",
                Reports = new List<ReportItemResponse>()
            };

            switch (targetType.ToUpper())
            {
                case "RECIPE":
                    var recipe = await _context.Recipes
                        .AsNoTracking()
                        .Include(r => r.Author)
                        .Include(r => r.Country)

                        // Many-to-many trực tiếp
                        .Include(r => r.Categories)
                        .Include(r => r.Tags)

                        // Các bảng con
                        .Include(r => r.RecipeIngredients)
                        .Include(r => r.RecipeSteps)
                            .ThenInclude(s => s.RecipeStepImages)  // nếu có bảng StepImage
                        .Include(r => r.RecipeImages)
                        .Include(r => r.RecipeVideos)

                        .FirstOrDefaultAsync(r => r.Id == targetId);

                    if (recipe != null)
                    {
                        response.TargetName = recipe.Title;
                        response.TargetDescription = recipe.Description ?? "Không có mô tả";

                        response.RecipeDetail = new RecipeResponseDto
                        {
                            Id = recipe.Id,
                            Title = recipe.Title,
                            Description = recipe.Description,
                            ThumbnailUrl = recipe.ThumbnailUrl,
                            AuthorId = recipe.AuthorId,
                            AuthorName = recipe.Author?.FullName ?? recipe.Author?.Username,
                            CountryId = recipe.CountryId,
                            CountryName = recipe.Country?.Name,
                            CookingTime = recipe.CookingTime,
                            ServingSize = recipe.ServingSize,
                            Difficulty = recipe.Difficulty,
                            Status = recipe.Status ?? "DRAFT",
                            CreatedAt = recipe.CreatedAt,
                            UpdatedAt = recipe.UpdatedAt,
                            ApprovedAt = recipe.ApprovedAt,

                            // Categories & Tags – lấy trực tiếp từ ICollection
                            Categories = recipe.Categories.Select(c => new CategoryDto
                            {
                                Id = c.Id,
                                Name = c.Name
                            }).ToList(),

                            Tags = recipe.Tags.Select(t => new TagDto
                            {
                                Id = t.Id,
                                Name = t.Name
                            }).ToList(),

                            // Nguyên liệu
                            Ingredients = recipe.RecipeIngredients.Select(i => new IngredientResponseDto
                            {
                                Id = i.Id,
                                Name = i.IngredientName,
                                Quantity = i.Quantity,
                                Unit = i.Unit,
                                DisplayOrder = i.DisplayOrder
                            }).OrderBy(x => x.DisplayOrder).ToList(),

                            // Các bước nấu
                            Steps = recipe.RecipeSteps.OrderBy(s => s.StepNumber).Select(s => new StepResponseDto
                            {
                                Id = s.Id,
                                StepNumber = s.StepNumber,
                                Title = s.Title,
                                Description = s.Description,
                                EstimatedTime = s.EstimatedTime,
                                Images = s.RecipeStepImages?.Select(img => new StepImageResponseDto
                                {
                                    Id = img.Id,
                                    ImageUrl = img.ImageUrl,
                                    Caption = img.Caption,
                                    DisplayOrder = img.DisplayOrder
                                }).OrderBy(x => x.DisplayOrder).ToList()
                            }).ToList(),

                            // Ảnh phụ
                            Images = recipe.RecipeImages.Select(img => new ImageResponseDto
                            {
                                Id = img.Id,
                                ImageUrl = img.ImageUrl,
                                IsCover = img.IsCover ?? false,
                                DisplayOrder = img.DisplayOrder
                            }).OrderBy(x => x.DisplayOrder).ToList(),

                            // Video
                            Videos = recipe.RecipeVideos.Select(v => new VideoResponseDto
                            {
                                Id = v.Id,
                                VideoUrl = v.VideoUrl,
                                Description = v.Description
                            }).ToList()
                        };
                    }
                    else
                    {
                        response.TargetName = "Công thức đã bị xóa";
                        response.TargetDescription = "Không thể tải nội dung";
                    }
                    break;

                case "USER":
                    var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == targetId);
                    response.TargetName = user?.Username ?? "Người dùng đã xóa";
                    response.TargetDescription = "Báo cáo hành vi người dùng";
                    break;

                case "COMMENT":
                    // Lấy nội dung comment từ report (đã lưu snapshot)
                    string? realContent = reports
                        .Where(r => !string.IsNullOrEmpty(r.DescriptionTemp))
                        .Select(r => r.DescriptionTemp)
                        .FirstOrDefault();
                    var content = realContent ?? "Bình luận đã bị xóa";
                    response.TargetName = $"Bình luận: \"{content.Truncate(100)}\"";
                    response.TargetDescription = content;

                    // === THÊM MỚI: LẤY RECIPEID + TITLE ===
                    var commentInDb = await _context.Comments
                        .AsNoTracking()
                        .Include(c => c.Recipe)
                        .FirstOrDefaultAsync(c => c.Id == targetId);

                    if (commentInDb != null)
                    {
                        response.RecipeId = commentInDb.RecipeId;
                        response.RecipeTitle = commentInDb.Recipe?.Title ?? "Công thức không rõ";
                    }
                    else
                    {
                        // Nếu comment đã bị xóa → cố lấy từ DescriptionTemp (nếu bạn lưu JSON snapshot có recipeId)
                        // (Tùy chọn, không bắt buộc)
                        response.RecipeId = 0;
                        response.RecipeTitle = "Công thức đã bị xóa hoặc không xác định";
                    }
                    break;

                default:
                    response.TargetName = "Không xác định";
                    break;
            }

            // Map reports
            response.Reports = reports.Select(r => new ReportItemResponse
            {
                Id = r.Id,
                ReporterUsername = r.Reporter?.Username ?? "Ẩn danh",
                Reason = r.Reason,
                DescriptionTemp = r.DescriptionTemp,
                Status = r.Status,
                HandledByUsername = r.HandledByNavigation?.Username,
                HandledReason = r.HandledReason,
                CreatedAt = (DateTime)r.CreatedAt
            })
            .OrderByDescending(x => x.CreatedAt)
            .ToList();

            return ApiResponse<ReportDetailResponse>.Success(response);
        }

        public async Task<ApiResponse<List<ReportSummaryResponse>>> GetGroupedPendingReportsAsync()
        {
            try
            {
                var query = from r in _context.Reports
                            where r.Status == "PENDING" || r.Status == "REVIEWING"
                            select r;

                var reports = await query.ToListAsync();

                var grouped = new List<ReportSummaryResponse>();

                foreach (var group in reports.GroupBy(r => new { r.TargetId, r.TargetType }))
                {
                    var first = group.First();
                    var isReviewing = group.Any(x => x.Status == "REVIEWING");

                    string targetName = "Không xác định";
                    string authorUsername = "unknown";

                    switch (first.TargetType)
                    {
                        case "RECIPE":
                            var recipe = await _context.Recipes
                                .Include(x => x.Author)
                                .FirstOrDefaultAsync(x => x.Id == first.TargetId);
                            targetName = recipe?.Title ?? "Công thức đã xóa";
                            authorUsername = recipe?.Author?.Username ?? "unknown";
                            break;

                        case "USER":
                            var user = await _context.Users
                                .FirstOrDefaultAsync(x => x.Id == first.TargetId);
                            targetName = user?.Username ?? "Người dùng đã xóa";
                            authorUsername = user?.Username ?? "unknown";
                            break;

                        case "COMMENT":
                            var comment = await _context.Comments
                                .Include(c => c.User)
                                .FirstOrDefaultAsync(c => c.Id == first.TargetId);
                            targetName = !string.IsNullOrEmpty(first.DescriptionTemp)
                                ? $"Bình luận: \"{first.DescriptionTemp.Truncate(80)}\""
                                : "Bình luận đã xóa";
                            authorUsername = comment?.User?.Username ?? "unknown";
                            break;
                    }

                    grouped.Add(new ReportSummaryResponse
                    {
                        TargetId = group.Key.TargetId,
                        TargetType = group.Key.TargetType,
                        TargetName = targetName,
                        AuthorUsername = authorUsername,
                        ReportCount = group.Count(),
                        LastReportedAt = group.Max(x => x.CreatedAt ?? DateTime.MinValue),
                        Status = isReviewing ? "REVIEWING" : "PENDING"
                    });
                }

                return ApiResponse<List<ReportSummaryResponse>>.Success(
                    grouped.OrderByDescending(x => x.LastReportedAt).ToList()
                );
            }
            catch (Exception ex)
            {
                return ApiResponse<List<ReportSummaryResponse>>.Fail(ex.Message);
            }
        }

    }







    // Helper để cắt ngắn nội dung bình luận
    public static class StringExtensions
    {
        public static string Truncate(this string? value, int maxLength)
            => string.IsNullOrEmpty(value) ? "" : value.Length <= maxLength ? value : value.Substring(0, maxLength) + "...";
    }
}