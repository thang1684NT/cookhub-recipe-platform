using CookingCommunity.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CookingCommunity.Interfaces
{
    public interface IMessageRepository
    {
        Task<Message?> GetByIdAsync(int id);
        Task<List<Message>> GetMessagesByConversationIdAsync(int conversationId);
        Task<Message> CreateAsync(Message message);
        Task<bool> MarkAsReadAsync(int conversationId, int userId);
        Task<int> GetUnreadCountAsync(int conversationId, int userId);
    }
}
