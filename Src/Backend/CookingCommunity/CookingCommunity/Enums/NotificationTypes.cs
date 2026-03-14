namespace CookingCommunity.Enums
{
    /// <summary>
    /// Các loại thông báo trong hệ thống
    /// </summary>
    public static class NotificationTypes
    {
        // User notifications - Thông báo cho người dùng
        public const string FOLLOW = "FOLLOW";                    // Có người theo dõi
        public const string RATING = "RATING";                    // Có người đánh giá công thức
        public const string COMMENT = "COMMENT";                  // Có người bình luận
        public const string COMMENT_REPLY = "COMMENT_REPLY";      // Có người trả lời bình luận
        public const string RECIPE_LIKED = "RECIPE_LIKED";        // Có người thích công thức
        public const string RECIPE_APPROVED = "RECIPE_APPROVED";  // Công thức được duyệt
        public const string RECIPE_REJECTED = "RECIPE_REJECTED";  // Công thức bị từ chối
        public const string REPORT_RESOLVED = "REPORT_RESOLVED";  // Báo cáo được giải quyết
        public const string REPORT_ACTION_TAKEN = "REPORT_ACTION_TAKEN"; // Bị report và có hành động xử lý
        public const string MESSAGE = "MESSAGE";                  // Tin nhắn mới

        // Moderator notifications - Thông báo cho moderator
        public const string RECIPE_PENDING = "RECIPE_PENDING";    // Công thức cần duyệt
        public const string REPORT_COMMENT = "REPORT_COMMENT";    // Báo cáo bình luận
        public const string REPORT_RECIPE = "REPORT_RECIPE";      // Báo cáo công thức
        public const string REPORT_USER = "REPORT_USER";          // Báo cáo tài khoản

        public const string RECIPE_PENDING_SUMMARY = "RECIPE_PENDING_SUMMARY"; // THÊM DÒNG NÀY - thông báo tổng



        /// <summary>
        /// Lấy tất cả các loại thông báo cho user
        /// </summary>
        public static readonly string[] UserNotificationTypes = {
            FOLLOW, RATING, COMMENT, COMMENT_REPLY, RECIPE_LIKED, 
            RECIPE_APPROVED, RECIPE_REJECTED, REPORT_RESOLVED, MESSAGE, REPORT_ACTION_TAKEN
        };

        /// <summary>
        /// Lấy tất cả các loại thông báo cho moderator
        /// </summary>
        public static readonly string[] ModeratorNotificationTypes = {
            RECIPE_PENDING, REPORT_COMMENT, REPORT_RECIPE, REPORT_USER, RECIPE_PENDING_SUMMARY
        };

        /// <summary>
        /// Kiểm tra xem notification type có hợp lệ không
        /// </summary>
        public static bool IsValidType(string type)
        {
            return UserNotificationTypes.Contains(type) || ModeratorNotificationTypes.Contains(type);
        }

        /// <summary>
        /// Kiểm tra xem có phải là notification cho moderator không
        /// </summary>
        public static bool IsModeratorNotification(string type)
        {
            return ModeratorNotificationTypes.Contains(type);
        }
    }

    /// <summary>
    /// Trạng thái đọc của thông báo
    /// </summary>
    public static class NotificationStatus
    {
        public const bool UNREAD = false;
        public const bool READ = true;
    }
}
