using CookingCommunity.DTO.Response;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CookingCommunity.Services
{
    public interface IConversationService
    {
        Task<List<ConversationListItemResponse>> GetUserConversationsAsync(int userId);
        Task<ConversationResponse> GetConversationByIdAsync(int conversationId, int userId);
    }
}
