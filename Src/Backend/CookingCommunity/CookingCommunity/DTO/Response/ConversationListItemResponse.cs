using System;

namespace CookingCommunity.DTO.Response
{
    public class ConversationListItemResponse
    {
        public int ConversationId { get; set; }
        public OtherUserDto OtherUser { get; set; } = new OtherUserDto();
        public string? LastMessage { get; set; }
        public DateTime? LastMessageTime { get; set; }
        public int UnreadCount { get; set; }
    }

    public class OtherUserDto
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
    }
}
