namespace CookingCommunity.DTO.Response
{
    public class CommentTreeDto : CommentResponseDto
    {
        public List<CommentTreeDto> Replies { get; set; } = new();
    }
}
