using CookingCommunity.Controllers;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    public class MessageController : ApiBaseController<MessageController>
    {
        private readonly IMessageService _messageService;
        private readonly IConversationService _conversationService;

        public MessageController(
            ILogger<MessageController> logger,
            IMessageService messageService,
            IConversationService conversationService)
            : base(logger)
        {
            _messageService = messageService;
            _conversationService = conversationService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.Parse(userIdClaim!);
        }

        /// <summary>
        /// Gửi tin nhắn đến một người dùng
        /// </summary>
        [HttpPost("send")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageRequest request)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var message = await _messageService.SendMessageAsync(userId, request);
                return ApiResponse<MessageResponse>.Success(message, "Message sent successfully");
            });
        }

        /// <summary>
        /// Lấy danh sách tất cả cuộc hội thoại của người dùng
        /// </summary>
        [HttpGet("conversations")]
        public async Task<IActionResult> GetConversations()
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var conversations = await _conversationService.GetUserConversationsAsync(userId);
                return ApiResponse<List<ConversationListItemResponse>>.Success(conversations);
            });
        }

        /// <summary>
        /// Lấy chi tiết cuộc hội thoại và tất cả tin nhắn
        /// </summary>
        [HttpGet("conversations/{conversationId}")]
        public async Task<IActionResult> GetConversation(int conversationId)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var conversation = await _conversationService.GetConversationByIdAsync(conversationId, userId);
                return ApiResponse<ConversationResponse>.Success(conversation);
            });
        }

        /// <summary>
        /// Lấy tin nhắn trong một cuộc hội thoại
        /// </summary>
        [HttpGet("conversations/{conversationId}/messages")]
        public async Task<IActionResult> GetMessages(int conversationId)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var messages = await _messageService.GetConversationMessagesAsync(conversationId, userId);
                return ApiResponse<List<MessageResponse>>.Success(messages);
            });
        }

        /// <summary>
        /// Đánh dấu tin nhắn là đã đọc
        /// </summary>
        [HttpPost("conversations/{conversationId}/read")]
        public async Task<IActionResult> MarkAsRead(int conversationId)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                await _messageService.MarkMessagesAsReadAsync(conversationId, userId);
                return ApiResponse<object>.Success(new { message = "Messages marked as read" });
            });
        }
    }
}
