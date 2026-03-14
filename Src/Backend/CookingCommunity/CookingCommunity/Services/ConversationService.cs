using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CookingCommunity.Services
{
    public class ConversationService : IConversationService
    {
        private readonly IConversationRepository _conversationRepo;
        private readonly IMessageRepository _messageRepo;
        private readonly IMapper _mapper;

        public ConversationService(
            IConversationRepository conversationRepo,
            IMessageRepository messageRepo,
            IMapper mapper)
        {
            _conversationRepo = conversationRepo;
            _messageRepo = messageRepo;
            _mapper = mapper;
        }

        public async Task<List<ConversationListItemResponse>> GetUserConversationsAsync(int userId)
        {
            var conversations = await _conversationRepo.GetUserConversationsAsync(userId);
            var result = new List<ConversationListItemResponse>();

            foreach (var conversation in conversations)
            {
                var otherParticipant = conversation.ConversationParticipants
                    .FirstOrDefault(cp => cp.UserId != userId);

                if (otherParticipant == null) continue;

                var lastMessage = conversation.Messages.FirstOrDefault();
                var unreadCount = await _messageRepo.GetUnreadCountAsync(conversation.Id, userId);

                result.Add(new ConversationListItemResponse
                {
                    ConversationId = conversation.Id,
                    OtherUser = new OtherUserDto
                    {
                        UserId = otherParticipant.UserId,
                        Username = otherParticipant.User.Username,
                        AvatarUrl = otherParticipant.User.AvatarUrl
                    },
                    LastMessage = lastMessage?.Content,
                    LastMessageTime = lastMessage?.SentAt,
                    UnreadCount = unreadCount
                });
            }

            return result;
        }

        public async Task<ConversationResponse> GetConversationByIdAsync(int conversationId, int userId)
        {
            var conversation = await _conversationRepo.GetByIdAsync(conversationId);
            
            if (conversation == null)
            {
                throw new AppException(ErrorCode.CONVERSATION_NOT_FOUND);
            }

            // Verify user is participant
            var isParticipant = conversation.ConversationParticipants.Any(cp => cp.UserId == userId);
            if (!isParticipant)
            {
                throw new AppException(ErrorCode.UNAUTHORIZED_ACCESS);
            }

            return _mapper.Map<ConversationResponse>(conversation);
        }
    }
}
