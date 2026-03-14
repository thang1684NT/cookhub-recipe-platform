using CookingCommunity.Interfaces;

namespace CookingCommunity.Services
{
    /// <summary>
    /// Service mẫu để demo cách tích hợp notification system vào các service khác
    /// </summary>
    public class ExampleNotificationUsage
    {
        private readonly INotificationEventService _notificationEventService;
        private readonly ILogger<ExampleNotificationUsage> _logger;

        public ExampleNotificationUsage(
            INotificationEventService notificationEventService,
            ILogger<ExampleNotificationUsage> logger)
        {
            _notificationEventService = notificationEventService;
            _logger = logger;
        }

        /// <summary>
        /// Ví dụ: Khi user đánh giá một công thức
        /// Gọi từ RatingService hoặc RecipeService
        /// </summary>
        public async Task HandleRecipeRatedAsync(int userId, int recipeId, int rating)
        {
            try
            {
                // Logic xử lý rating...
                
                // Tạo thông báo cho tác giả công thức
                await _notificationEventService.NotifyRecipeRatedAsync(userId, recipeId, rating);
                
                _logger.LogInformation($"Recipe {recipeId} rated {rating} stars by user {userId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling recipe rating: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi user bình luận về một công thức
        /// Gọi từ CommentService
        /// </summary>
        public async Task HandleRecipeCommentedAsync(int userId, int recipeId, string comment)
        {
            try
            {
                // Logic xử lý comment...
                
                // Tạo thông báo cho tác giả công thức
                await _notificationEventService.NotifyRecipeCommentedAsync(userId, recipeId, comment);
                
                _logger.LogInformation($"Recipe {recipeId} commented by user {userId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling recipe comment: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi user thích một công thức
        /// Gọi từ FavoriteService hoặc LikeService
        /// </summary>
        public async Task HandleRecipeLikedAsync(int userId, int recipeId)
        {
            try
            {
                // Logic xử lý like...
                
                // Tạo thông báo cho tác giả công thức
                await _notificationEventService.NotifyRecipeLikedAsync(userId, recipeId);
                
                _logger.LogInformation($"Recipe {recipeId} liked by user {userId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling recipe like: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi moderator duyệt công thức
        /// Gọi từ AdminRecipeService
        /// </summary>
        public async Task HandleRecipeApprovedAsync(int recipeId)
        {
            try
            {
                // Logic duyệt công thức...
                
                // Tạo thông báo cho tác giả
                await _notificationEventService.NotifyRecipeApprovedAsync(recipeId);
                
                _logger.LogInformation($"Recipe {recipeId} approved");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling recipe approval: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi moderator từ chối công thức
        /// Gọi từ AdminRecipeService
        /// </summary>
        public async Task HandleRecipeRejectedAsync(int recipeId, string reason)
        {
            try
            {
                // Logic từ chối công thức...
                
                // Tạo thông báo cho tác giả
                await _notificationEventService.NotifyRecipeRejectedAsync(recipeId, reason);
                
                _logger.LogInformation($"Recipe {recipeId} rejected: {reason}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling recipe rejection: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi có công thức mới cần duyệt
        /// Gọi từ RecipeService khi user submit công thức
        /// </summary>
        public async Task HandleNewRecipeSubmittedAsync(int recipeId)
        {
            try
            {
                // Logic xử lý submit công thức...
                
                // Thông báo cho moderators
                await _notificationEventService.NotifyModeratorRecipePendingAsync(recipeId);
                
                _logger.LogInformation($"New recipe {recipeId} submitted for approval");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling new recipe submission: {recipeId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi có báo cáo mới
        /// Gọi từ ReportService
        /// </summary>
        public async Task HandleNewReportAsync(int reportId, string reportType)
        {
            try
            {
                // Logic xử lý báo cáo...
                
                // Thông báo cho moderators
                await _notificationEventService.NotifyModeratorNewReportAsync(reportId, reportType);
                
                _logger.LogInformation($"New {reportType} report {reportId} submitted");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling new report: {reportId}");
            }
        }

        /// <summary>
        /// Ví dụ: Khi báo cáo được giải quyết
        /// Gọi từ AdminReportService
        /// </summary>
        public async Task HandleReportResolvedAsync(int reportId, int reporterId, string resolution)
        {
            try
            {
                // Logic giải quyết báo cáo...
                
                // Thông báo cho người báo cáo
                await _notificationEventService.NotifyReportResolvedAsync(reportId, reporterId, resolution);
                
                _logger.LogInformation($"Report {reportId} resolved: {resolution}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error handling report resolution: {reportId}");
            }
        }
    }
}
