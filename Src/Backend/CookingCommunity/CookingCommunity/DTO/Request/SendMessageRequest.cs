namespace CookingCommunity.DTO.Request
{
    public class SendMessageRequest
    {
        public int RecipientId { get; set; }
        public string Content { get; set; } = string.Empty;
    }
}
