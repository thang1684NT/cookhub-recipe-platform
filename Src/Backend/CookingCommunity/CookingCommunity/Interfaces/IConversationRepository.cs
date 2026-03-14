using CookingCommunity.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CookingCommunity.Interfaces
{
    public interface IConversationRepository
    {
        Task<Conversation?> GetByIdAsync(int id);
        Task<Conversation?> GetConversationByParticipantsAsync(int user1Id, int user2Id);
        Task<List<Conversation>> GetUserConversationsAsync(int userId);
        Task<Conversation> CreateAsync(Conversation conversation);
        Task AddParticipantAsync(int conversationId, int userId);
        Task UpdateLastReadAsync(int conversationId, int userId);
    }
}
