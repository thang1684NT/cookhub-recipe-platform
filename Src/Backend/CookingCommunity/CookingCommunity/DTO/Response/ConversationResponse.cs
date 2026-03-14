using System;
using System.Collections.Generic;

namespace CookingCommunity.DTO.Response
{
    public class ConversationResponse
    {
        public int ConversationId { get; set; }
        public List<ParticipantDto> Participants { get; set; } = new List<ParticipantDto>();
        public List<MessageResponse> Messages { get; set; } = new List<MessageResponse>();
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class ParticipantDto
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
    }
}
