namespace CookingCommunity.DTO.Response
{
    public class ApprovalHistoryResponse
    {
        public int RecipeId { get; set; }
        public string RecipeTitle { get; set; } = string.Empty;
        public string ModeratorName { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string? Reason { get; set; }
        public DateTime CreatedAt { get; set; } // BẮT BUỘC CÓ
        public string? ThumbnailUrl { get; set; }
        public int LikeCount { get; set; }
        public int CommentCount { get; set; }
    }
}
