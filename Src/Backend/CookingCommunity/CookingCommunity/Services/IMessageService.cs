using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CookingCommunity.Services
{
    public interface IMessageService
    {
        Task<MessageResponse> SendMessageAsync(int senderId, SendMessageRequest request);
        Task<List<MessageResponse>> GetConversationMessagesAsync(int conversationId, int userId);
        Task<bool> MarkMessagesAsReadAsync(int conversationId, int userId);
    }
}
