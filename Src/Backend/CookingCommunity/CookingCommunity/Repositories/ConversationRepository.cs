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
    public class ConversationRepository : IConversationRepository
    {
        private readonly CookingCommunityContext _context;

        public ConversationRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<Conversation?> GetByIdAsync(int id)
        {
            return await _context.Conversations
                .Include(c => c.ConversationParticipants)
                    .ThenInclude(cp => cp.User)
                .Include(c => c.Messages.OrderBy(m => m.SentAt))
                    .ThenInclude(m => m.Sender)
                .FirstOrDefaultAsync(c => c.Id == id);
        }

        public async Task<Conversation?> GetConversationByParticipantsAsync(int user1Id, int user2Id)
        {
            return await _context.Conversations
                .Include(c => c.ConversationParticipants)
                .Where(c => c.ConversationParticipants.Count == 2
                    && c.ConversationParticipants.Any(cp => cp.UserId == user1Id)
                    && c.ConversationParticipants.Any(cp => cp.UserId == user2Id))
                .FirstOrDefaultAsync();
        }

        public async Task<List<Conversation>> GetUserConversationsAsync(int userId)
        {
            return await _context.Conversations
                .Include(c => c.ConversationParticipants)
                    .ThenInclude(cp => cp.User)
                .Include(c => c.Messages.OrderByDescending(m => m.SentAt).Take(1))
                    .ThenInclude(m => m.Sender)
                .Where(c => c.ConversationParticipants.Any(cp => cp.UserId == userId))
                .OrderByDescending(c => c.UpdatedAt ?? c.CreatedAt)
                .ToListAsync();
        }

        public async Task<Conversation> CreateAsync(Conversation conversation)
        {
            conversation.CreatedAt = DateTime.Now;
            
            _context.Conversations.Add(conversation);
            await _context.SaveChangesAsync();
            
            return conversation;
        }

        public async Task AddParticipantAsync(int conversationId, int userId)
        {
            var participant = new ConversationParticipant
            {
                ConversationId = conversationId,
                UserId = userId,
                JoinedAt = DateTime.Now
            };

            _context.ConversationParticipants.Add(participant);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateLastReadAsync(int conversationId, int userId)
        {
            var participant = await _context.ConversationParticipants
                .FirstOrDefaultAsync(cp => cp.ConversationId == conversationId && cp.UserId == userId);

            if (participant != null)
            {
                participant.LastReadAt = DateTime.Now;
                await _context.SaveChangesAsync();
            }
        }
    }
}
