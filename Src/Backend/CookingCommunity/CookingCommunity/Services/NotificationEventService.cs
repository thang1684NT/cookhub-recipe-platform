using CookingCommunity.Enums;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface INotificationEventService
    {
        // User notification events
        Task NotifyUserFollowedAsync(int followerId, int followedUserId);
        Task NotifyRecipeRatedAsync(int raterId, int recipeId, int rating);
        Task NotifyRecipeCommentedAsync(int commenterId, int recipeId, string comment);
        Task NotifyRecipeLikedAsync(int likerId, int recipeId);
        Task NotifyCommentRepliedAsync(int replierId, int parentCommentId, string replyContent);
        Task NotifyRecipeApprovedAsync(int recipeId);
        Task NotifyRecipeRejectedAsync(int recipeId, string reason);
        Task NotifyReportResolvedAsync(int reportId, int reporterId, string resolution);
        Task NotifyNewMessageAsync(int recipientId, string senderUsername, string messageContent);
        Task NotifyUserOfReportOutcomeAsync(int targetUserId, int reportId, string outcomeMessage);

        // Moderator notification events
        Task NotifyModeratorRecipePendingAsync(int recipeId);
        Task NotifyModeratorNewReportAsync(int reportId, string reportType);
    }

    public class NotificationEventService : INotificationEventService
    {
        private readonly INotificationRepository _notificationRepository;
        private readonly IUserRepository _userRepository;
        private readonly IRecipeRepository _recipeRepository;
        private readonly ICommentRepository _commentRepository;
        private readonly ILogger<NotificationEventService> _logger;

        public NotificationEventService(
            INotificationRepository notificationRepository,
            IUserRepository userRepository,
            IRecipeRepository recipeRepository,
            ICommentRepository commentRepository,
            ILogger<NotificationEventService> logger)
        {
            _notificationRepository = notificationRepository;
            _userRepository = userRepository;
            _recipeRepository = recipeRepository;
            _commentRepository = commentRepository;
            _logger = logger;
        }

        #region User Notifications

        public async Task NotifyUserFollowedAsync(int followerId, int followedUserId)
        {
            try
            {
                var follower = await _userRepository.GetUserByIdAsync(followerId);
                if (follower == null) return;

                var notification = new Notification
                {
                    UserId = followedUserId,
                    Type = NotificationTypes.FOLLOW,
                    Message = $"{follower.Username} đã bắt đầu theo dõi bạn|link:/profile/{followerId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created follow notification: {followerId} -> {followedUserId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating follow notification: {followerId} -> {followedUserId}");
            }
        }

        public async Task NotifyRecipeRatedAsync(int raterId, int recipeId, int rating)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                var rater = await _userRepository.GetUserByIdAsync(raterId);
                if (rater == null) return;

                var notification = new Notification
                {
                    UserId = recipe.AuthorId,
                    Type = NotificationTypes.RATING,
                    Message = $"{rater.Username} đã đánh giá {rating} sao cho công thức '{recipe.Title}' của bạn|link:/recipes/{recipeId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created rating notification: recipe {recipeId}, rating {rating}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating rating notification for recipe {recipeId}");
            }
        }

        public async Task NotifyRecipeCommentedAsync(int commenterId, int recipeId, string comment)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                var commenter = await _userRepository.GetUserByIdAsync(commenterId);
                if (commenter == null) return;

                // Don't notify if user comments on their own recipe
                if (commenterId == recipe.AuthorId) return;

                var notification = new Notification
                {
                    UserId = recipe.AuthorId,
                    Type = NotificationTypes.COMMENT,
                    Message = $"{commenter.Username} đã bình luận về công thức '{recipe.Title}' của bạn: \"{comment.Substring(0, Math.Min(50, comment.Length))}...\"|link:/recipes/{recipeId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created comment notification: recipe {recipeId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating comment notification for recipe {recipeId}");
            }
        }

        public async Task NotifyRecipeLikedAsync(int likerId, int recipeId)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                var liker = await _userRepository.GetUserByIdAsync(likerId);
                if (liker == null) return;

                // Don't notify if user likes their own recipe
                if (likerId == recipe.AuthorId) return;

                var notification = new Notification
                {
                    UserId = recipe.AuthorId,
                    Type = NotificationTypes.RECIPE_LIKED,
                    Message = $"{liker.Username} đã thích công thức '{recipe.Title}' của bạn|link:/recipes/{recipeId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created like notification: recipe {recipeId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating like notification for recipe {recipeId}");
            }
        }

        public async Task NotifyCommentRepliedAsync(int replierId, int parentCommentId, string replyContent)
        {
            try
            {
                var parentComment = await _commentRepository.GetCommentByIdAsync(parentCommentId);
                if (parentComment == null) return;
                
                var recipe = await _recipeRepository.GetRecipeByIdAsync(parentComment.RecipeId);
                if (recipe == null) return;

                var replier = await _userRepository.GetUserByIdAsync(replierId);
                if (replier == null) return;

                if (parentComment.UserId == replierId) return;

                var snippet = replyContent.Length > 50 ? replyContent.Substring(0, 50) + "..." : replyContent;

                var notification = new Notification
                {
                    UserId = parentComment.UserId,
                    Type = NotificationTypes.COMMENT_REPLY,
                    Message = $"{replier.Username} đã trả lời bình luận của bạn: \"{snippet}\"|link:/recipes/{recipe.Id}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created comment reply notification: parentComment {parentCommentId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating comment reply notification for comment {parentCommentId}");
            }
        }
  
        public async Task NotifyRecipeApprovedAsync(int recipeId)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                var notification = new Notification
                {
                    UserId = recipe.AuthorId,
                    Type = NotificationTypes.RECIPE_APPROVED,
                    Message = $"Công thức '{recipe.Title}' của bạn đã được duyệt và xuất bản thành công!|link:/recipes/{recipeId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created recipe approved notification: recipe {recipeId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating recipe approved notification for recipe {recipeId}");
            }
        }

        public async Task NotifyRecipeRejectedAsync(int recipeId, string reason)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                var notification = new Notification
                {
                    UserId = recipe.AuthorId,
                    Type = NotificationTypes.RECIPE_REJECTED,
                    Message = $"Công thức '{recipe.Title}' của bạn đã bị từ chối. Lý do: {reason}|link:/recipes/{recipeId}"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created recipe rejected notification: recipe {recipeId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating recipe rejected notification for recipe {recipeId}");
            }
        }

        public async Task NotifyReportResolvedAsync(int reportId, int reporterId, string resolution)
        {
            try
            {
                var notification = new Notification
                {
                    UserId = reporterId,
                    Type = NotificationTypes.REPORT_RESOLVED,
                    Message = $"Báo cáo #{reportId} của bạn đã được xử lý. Kết quả: {resolution}|link:/my-profile"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created report resolved notification: report {reportId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating report resolved notification for report {reportId}");
            }
        }

        public async Task NotifyNewMessageAsync(int recipientId, string senderUsername, string messageContent)
        {
            try
            {
                var snippet = messageContent.Length > 50 ? messageContent.Substring(0, 50) + "..." : messageContent;

                var notification = new Notification
                {
                    UserId = recipientId,
                    Type = NotificationTypes.MESSAGE,
                    Message = $"{senderUsername} đã gửi tin nhắn cho bạn: \"{snippet}\""
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created new message notification for user {recipientId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating new message notification for user {recipientId}");
            }
        }

        public async Task NotifyUserOfReportOutcomeAsync(int targetUserId, int reportId, string outcomeMessage)
        {
            try
            {
                var notification = new Notification
                {
                    UserId = targetUserId,
                    Type = NotificationTypes.REPORT_ACTION_TAKEN,
                    Message = $"{outcomeMessage}|link:/my-profile"
                };

                await _notificationRepository.CreateNotificationAsync(notification);
                _logger.LogInformation($"Created report outcome notification for user {targetUserId} regarding report {reportId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating report outcome notification for user {targetUserId}");
            }
        }

        #endregion

        #region Moderator Notifications

        public async Task NotifyModeratorRecipePendingAsync(int recipeId)
        {
            try
            {
                var recipe = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (recipe == null) return;

                // Get all moderators and admins
                var moderators = await GetModeratorsAsync();
                if (!moderators.Any()) return;

                // Create only one notification for all moderators (using first moderator's ID)
                var notification = new Notification
                {
                    UserId = moderators.First().Id,
                    Type = NotificationTypes.RECIPE_PENDING,
                    Message = $"Có công thức mới cần duyệt: '{recipe.Title}' từ {recipe.Author?.Username}|link:/moderator/recipes"
                };

                await _notificationRepository.CreateNotificationAsync(notification);

                _logger.LogInformation($"Created recipe pending notification for recipe {recipeId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating recipe pending notification for recipe {recipeId}");
            }
        }

        public async Task NotifyModeratorNewReportAsync(int reportId, string reportType)
        {
            try
            {
                var moderators = await GetModeratorsAsync();
                if (!moderators.Any()) return;

                string notificationType = reportType.ToUpper() switch
                {
                    "COMMENT" => NotificationTypes.REPORT_COMMENT,
                    "RECIPE" => NotificationTypes.REPORT_RECIPE,
                    "USER" => NotificationTypes.REPORT_USER,
                    _ => NotificationTypes.REPORT_COMMENT
                };

                string typeText = reportType.ToLower() switch
                {
                    "comment" => "bình luận",
                    "recipe" => "công thức",
                    "user" => "tài khoản",
                    _ => "nội dung"
                };

                // Create only one notification for all moderators (using first moderator's ID)
                var notification = new Notification
                {
                    UserId = moderators.First().Id,
                    Type = notificationType,
                    Message = $"Có báo cáo mới về {typeText} cần xử lý (ID: #{reportId})|link:/moderator/reports"
                };

                await _notificationRepository.CreateNotificationAsync(notification);

                _logger.LogInformation($"Created new report notification for report {reportId}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating new report notification for report {reportId}");
            }
        }

        #endregion

        #region Helper Methods

        private async Task<List<Models.User>> GetModeratorsAsync()
        {
            var rolesToFetch = new List<string> { "Moderator", "Admin" };
            var users = await _userRepository.GetUsersByRolesAsync(rolesToFetch);
            return users.ToList();
        }

        #endregion
    }
}
