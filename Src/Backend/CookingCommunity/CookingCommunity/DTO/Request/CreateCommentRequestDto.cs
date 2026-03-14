namespace CookingCommunity.DTO.Request
{
    public class CreateCommentRequestDto
    {
        public int RecipeId { get; set; }
        public int? ParentId { get; set; }
        public string Content { get; set; }
    }
}
