using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Hubs;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CookingCommunity.Services
{
    public class MessageService : IMessageService
    {
        private readonly IMessageRepository _messageRepo;
        private readonly IConversationRepository _conversationRepo;
        private readonly IUserRepository _userRepo;
        private readonly IMapper _mapper;
        private readonly INotificationEventService _notificationEventService;
        private readonly IHubContext<ChatHub> _hubContext;

        public MessageService(
            IMessageRepository messageRepo,
            IConversationRepository conversationRepo,
            IUserRepository userRepo,
            IMapper mapper,
            INotificationEventService notificationEventService,
            IHubContext<ChatHub> hubContext)
        {
            _messageRepo = messageRepo;
            _conversationRepo = conversationRepo;
            _userRepo = userRepo;
            _mapper = mapper;
            _notificationEventService = notificationEventService;
            _hubContext = hubContext;
        }

        public async Task<MessageResponse> SendMessageAsync(int senderId, SendMessageRequest request)
        {
            // Validate recipient exists
            var recipient = await _userRepo.GetUserByIdAsync(request.RecipientId);
            if (recipient == null)
            {
                throw new AppException(ErrorCode.USER_NOT_FOUND);
            }

            // Check if sender exists
            var sender = await _userRepo.GetUserByIdAsync(senderId);
            if (sender == null)
            {
                throw new AppException(ErrorCode.USER_NOT_FOUND);
            }

            // Cannot send message to yourself
            if (senderId == request.RecipientId)
            {
                throw new AppException(ErrorCode.CANNOT_MESSAGE_YOURSELF);
            }

            // Find or create conversation
            var conversation = await _conversationRepo.GetConversationByParticipantsAsync(senderId, request.RecipientId);
            
            if (conversation == null)
            {
                // Create new conversation
                conversation = await _conversationRepo.CreateAsync(new Conversation());
                
                // Add both participants
                await _conversationRepo.AddParticipantAsync(conversation.Id, senderId);
                await _conversationRepo.AddParticipantAsync(conversation.Id, request.RecipientId);
            }

            // Create message
            var message = new Message
            {
                ConversationId = conversation.Id,
                SenderId = senderId,
                Content = request.Content
            };

            var createdMessage = await _messageRepo.CreateAsync(message);

            // Update conversation timestamp
            conversation.UpdatedAt = DateTime.Now;

            // ✅ REALTIME: Broadcast message qua SignalR
            try
            {
                var messageResponse = _mapper.Map<MessageResponse>(createdMessage);
                
                // Gửi đến recipient nếu online
                var recipientConnectionId = ChatHub.GetUserConnectionId(request.RecipientId);
                if (recipientConnectionId != null)
                {
                    await _hubContext.Clients.Client(recipientConnectionId)
                        .SendAsync("ReceiveMessage", messageResponse);
                    
                    Console.WriteLine($"[SignalR] Message sent to user {request.RecipientId} via SignalR");
                }
                
                // Cũng gửi đến sender để sync across devices
                var senderConnectionId = ChatHub.GetUserConnectionId(senderId);
                if (senderConnectionId != null)
                {
                    await _hubContext.Clients.Client(senderConnectionId)
                        .SendAsync("MessageSent", messageResponse);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SignalR] Failed to broadcast message: {ex.Message}");
            }

            // Send notification to recipient (non-blocking)
            try
            {
                await _notificationEventService.NotifyNewMessageAsync(
                    request.RecipientId, 
                    sender.Username, 
                    request.Content);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notify] New message notification failed: {ex.Message}");
            }

            return _mapper.Map<MessageResponse>(createdMessage);
        }

        public async Task<List<MessageResponse>> GetConversationMessagesAsync(int conversationId, int userId)
        {
            // Verify user is participant
            var conversation = await _conversationRepo.GetByIdAsync(conversationId);
            if (conversation == null)
            {
                throw new AppException(ErrorCode.CONVERSATION_NOT_FOUND);
            }

            var isParticipant = conversation.ConversationParticipants.Any(cp => cp.UserId == userId);
            if (!isParticipant)
            {
                throw new AppException(ErrorCode.UNAUTHORIZED_ACCESS);
            }

            var messages = await _messageRepo.GetMessagesByConversationIdAsync(conversationId);
            return _mapper.Map<List<MessageResponse>>(messages);
        }

        public async Task<bool> MarkMessagesAsReadAsync(int conversationId, int userId)
        {
            // Verify user is participant
            var conversation = await _conversationRepo.GetByIdAsync(conversationId);
            if (conversation == null)
            {
                throw new AppException(ErrorCode.CONVERSATION_NOT_FOUND);
            }

            var isParticipant = conversation.ConversationParticipants.Any(cp => cp.UserId == userId);
            if (!isParticipant)
            {
                throw new AppException(ErrorCode.UNAUTHORIZED_ACCESS);
            }

            await _conversationRepo.UpdateLastReadAsync(conversationId, userId);
            return await _messageRepo.MarkAsReadAsync(conversationId, userId);
        }
    }
}
