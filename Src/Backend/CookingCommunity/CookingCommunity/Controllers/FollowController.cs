using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Models;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/follows")]
    [ApiController]
    public class FollowController : ApiBaseController<FollowController>
    {
        private readonly IFollowService _followService;

        public FollowController(
            ILogger<FollowController> logger,
            IFollowService followService) : base(logger)
        {
            _followService = followService;
        }

        /// <summary>
        /// Follow một user
        /// </summary>
        [Authorize]
        [HttpPost("{followingId}")]
        public Task<IActionResult> FollowUser(int followingId)
        {
            return SafeAction(async () =>
            {
                var followerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _followService.FollowUserAsync(followerId, followingId);
            });
        }

        /// <summary>
        /// Unfollow một user
        /// </summary>
        [Authorize]
        [HttpDelete("{followingId}")]
        public Task<IActionResult> UnfollowUser(int followingId)
        {
            return SafeAction(async () =>
            {
                var followerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _followService.UnfollowUserAsync(followerId, followingId);
            });
        }

        /// <summary>
        /// Lấy danh sách users đang follow
        /// Nếu userId được cung cấp, lấy danh sách của user đó
        /// Nếu không, lấy danh sách của user hiện tại
        /// </summary>
        [Authorize]
        [HttpGet("following")]
        public Task<IActionResult> GetFollowing([FromQuery] int? userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var targetUserId = userId ?? currentUserId;
                return await _followService.GetFollowingAsync(targetUserId, page, pageSize);
            });
        }

        /// <summary>
        /// Lấy danh sách followers
        /// Nếu userId được cung cấp, lấy danh sách của user đó
        /// Nếu không, lấy danh sách của user hiện tại
        /// </summary>
        [Authorize]
        [HttpGet("followers")]
        public Task<IActionResult> GetFollowers([FromQuery] int? userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var targetUserId = userId ?? currentUserId;
                return await _followService.GetFollowersAsync(targetUserId, page, pageSize);
            });
        }
    }
}
