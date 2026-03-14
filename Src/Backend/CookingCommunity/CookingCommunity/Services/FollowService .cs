using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public class FollowService : IFollowService
    {
        private readonly IFollowRepository _followRepository;
        private readonly IUserRepository _userRepository;
        private readonly INotificationEventService _notificationEventService;
        private readonly IActivityLoggerService _activityLogger;
        private readonly IMapper _mapper;
        private readonly ILogger<FollowService> _logger;

        public FollowService(
            IFollowRepository followRepository,
            IUserRepository userRepository,
            INotificationEventService notificationEventService,
            IActivityLoggerService activityLogger,
            IMapper mapper,
            ILogger<FollowService> logger)
        {
            _followRepository = followRepository;
            _userRepository = userRepository;
            _notificationEventService = notificationEventService;
            _activityLogger = activityLogger;
            _mapper = mapper;
            _logger = logger;
        }

        public async Task<ApiResponse<object>> FollowUserAsync(int followerId, int followingId)
        {
            _logger.LogInformation($"Follow request: {followerId} -> {followingId}");

            // Validate: Cannot follow yourself
            if (followerId == followingId)
            {
                return ApiResponse<object>.Fail("Cannot follow yourself", 400);
            }

            // Check if user exists
            var user = await _userRepository.GetUserByIdAsync(followingId);
            if (user == null)
            {
                return ApiResponse<object>.Fail("User not found", 404);
            }

            // Check if already following
            var isAlreadyFollowing = await _followRepository.IsFollowingAsync(followerId, followingId);
            if (isAlreadyFollowing)
            {
                _logger.LogInformation($"Already following: {followerId} -> {followingId}");
                return ApiResponse<object>.Success(null, "Already following this user");
            }

            try
            {
                var follow = new Follow
                {
                    FollowerId = followerId,
                    FollowingId = followingId,
                    CreatedAt = DateTime.Now
                };

                await _followRepository.AddFollowAsync(follow);
                // ghi log follow user
                await _activityLogger.LogFollowedUserAsync(
                   followerId: followerId,
                   followedUserId: followingId,
                   followedUserName: user.Username ?? user.FullName ?? $"User {followingId}"
               );
                // Create notification for the followed user
                await _notificationEventService.NotifyUserFollowedAsync(followerId, followingId);

                _logger.LogInformation($"Follow success: {followerId} -> {followingId}");
                return ApiResponse<object>.Success(null, "User followed successfully");
            }
            catch (Exception ex) when (ex.Message.Contains("PRIMARY KEY") || ex.Message.Contains("duplicate"))
            {
                
                _logger.LogWarning($"Duplicate follow attempt: {followerId} -> {followingId}");
                return ApiResponse<object>.Success(null, "Already following this user");
            }
        }

        public async Task<ApiResponse<object>> UnfollowUserAsync(int followerId, int followingId)
        {
            _logger.LogInformation($"Unfollow request: {followerId} -> {followingId}");

            // Check if currently following
            var isFollowing = await _followRepository.IsFollowingAsync(followerId, followingId);
            if (!isFollowing)
            {
                _logger.LogInformation($"Not following: {followerId} -> {followingId}");
                return ApiResponse<object>.Success(null, "Not following this user");
            }

            // ✅lấy thông itn user trước khi unfl (để log activity)
            var user = await _userRepository.GetUserByIdAsync(followingId);
            var userName = user?.Username ?? user?.FullName ?? $"User {followingId}";

            // Create a follow object for deletion
            var follow = new Follow
            {
                FollowerId = followerId,
                FollowingId = followingId
            };

            await _followRepository.RemoveFollowAsync(follow);

            // ghi log unfollow 
            await _activityLogger.LogUnfollowedUserAsync(
                followerId: followerId,
                followedUserId: followingId,
                followedUserName: userName
            );

            _logger.LogInformation($"Unfollow success: {followerId} -> {followingId}");
            return ApiResponse<object>.Success(null, "User unfollowed successfully");
        }

        public async Task<ApiResponse<IEnumerable<UserDto>>> GetFollowingAsync(int userId, int page = 1, int pageSize = 10)
        {
            var users = await _followRepository.GetFollowedUsersAsync(userId, page, pageSize);
            var userDtos = users.Select(u => _mapper.Map<UserDto>(u)).ToList();
            return ApiResponse<IEnumerable<UserDto>>.Success(userDtos, "Following list retrieved successfully");
        }

        public async Task<ApiResponse<IEnumerable<UserDto>>> GetFollowersAsync(int userId, int page = 1, int pageSize = 10)
        {
            var users = await _followRepository.GetFollowersAsync(userId, page, pageSize);
            var userDtos = users.Select(u => _mapper.Map<UserDto>(u)).ToList();
            return ApiResponse<IEnumerable<UserDto>>.Success(userDtos, "Followers list retrieved successfully");
        }
    }
}
