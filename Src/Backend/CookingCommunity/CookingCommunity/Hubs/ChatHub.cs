using CookingCommunity.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;
using System.Security.Claims;

namespace CookingCommunity.Hubs
{
    [Authorize]
    public class ChatHub : Hub
    {
        // Dictionary để track connectionId theo userId
        private static readonly ConcurrentDictionary<int, string> _userConnections = new();

        public override async Task OnConnectedAsync()
        {
            var userIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            if (int.TryParse(userIdClaim, out int userId))
            {
                _userConnections[userId] = Context.ConnectionId;
                Console.WriteLine($"[SignalR] User {userId} connected with connectionId: {Context.ConnectionId}");
                
                // Notify user về online status
                await Clients.Others.SendAsync("UserOnline", userId);
            }

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            if (int.TryParse(userIdClaim, out int userId))
            {
                _userConnections.TryRemove(userId, out _);
                Console.WriteLine($"[SignalR] User {userId} disconnected");
                
                // Notify user về offline status
                await Clients.Others.SendAsync("UserOffline", userId);
            }

            await base.OnDisconnectedAsync(exception);
        }

        /// <summary>
        /// Gửi tin nhắn private đến một user cụ thể (được gọi từ frontend)
        /// </summary>
        public async Task SendPrivateMessage(int recipientId, string message)
        {
            var senderIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            if (int.TryParse(senderIdClaim, out int senderId))
            {
                // Gửi đến recipient nếu họ đang online
                if (_userConnections.TryGetValue(recipientId, out string? connectionId))
                {
                    await Clients.Client(connectionId).SendAsync("ReceiveMessage", senderId, message);
                }
            }
        }

        /// <summary>
        /// Kiểm tra user có đang online không
        /// </summary>
        public static bool IsUserOnline(int userId)
        {
            return _userConnections.ContainsKey(userId);
        }

        /// <summary>
        /// Lấy connectionId của user (dùng từ service)
        /// </summary>
        public static string? GetUserConnectionId(int userId)
        {
            _userConnections.TryGetValue(userId, out string? connectionId);
            return connectionId;
        }
    }
}
