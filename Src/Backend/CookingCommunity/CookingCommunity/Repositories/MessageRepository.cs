using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CookingCommunity.Repositories
{
    public class MessageRepository : IMessageRepository
    {
        private readonly CookingCommunityContext _context;

        public MessageRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<Message?> GetByIdAsync(int id)
        {
            return await _context.Messages
                .Include(m => m.Sender)
                .Include(m => m.Conversation)
                .FirstOrDefaultAsync(m => m.Id == id);
        }

        public async Task<List<Message>> GetMessagesByConversationIdAsync(int conversationId)
        {
            return await _context.Messages
                .Include(m => m.Sender)
                .Where(m => m.ConversationId == conversationId)
                .OrderBy(m => m.SentAt)
                .ToListAsync();
        }

        public async Task<Message> CreateAsync(Message message)
        {
            message.SentAt = DateTime.Now;
            message.IsRead = false;

            _context.Messages.Add(message);
            await _context.SaveChangesAsync();

            // Load navigation properties
            await _context.Entry(message)
                .Reference(m => m.Sender)
                .LoadAsync();

            return message;
        }

        public async Task<bool> MarkAsReadAsync(int conversationId, int userId)
        {
            var unreadMessages = await _context.Messages
                .Where(m => m.ConversationId == conversationId 
                    && m.SenderId != userId 
                    && !m.IsRead)
                .ToListAsync();

            if (unreadMessages.Any())
            {
                foreach (var message in unreadMessages)
                {
                    message.IsRead = true;
                    message.ReadAt = DateTime.Now;
                }

                await _context.SaveChangesAsync();
                return true;
            }

            return false;
        }

        public async Task<int> GetUnreadCountAsync(int conversationId, int userId)
        {
            return await _context.Messages
                .Where(m => m.ConversationId == conversationId 
                    && m.SenderId != userId 
                    && !m.IsRead)
                .CountAsync();
        }
    }
}
