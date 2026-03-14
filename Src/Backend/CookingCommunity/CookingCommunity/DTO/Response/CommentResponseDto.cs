namespace CookingCommunity.DTO.Response
{
    public class CommentResponseDto
    {
        public int Id { get; set; }
        public int RecipeId { get; set; }
        public int UserId { get; set; }
        public string Username { get; set; } // From User
        public string AvatarUrl { get; set; } // From User, optional
        public int? ParentId { get; set; }
        public string Content { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
