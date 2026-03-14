using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public class UserActivityService : IUserActivityService
    {
        private readonly IUserActivityRepository _userActivityRepository;
        private readonly IMapper _mapper;
        private readonly ILogger<UserActivityService> _logger;

        public UserActivityService(
            IUserActivityRepository userActivityRepository,
            IMapper mapper,
            ILogger<UserActivityService> logger)
        {
            _userActivityRepository = userActivityRepository;
            _mapper = mapper;
            _logger = logger;
        }

        public async Task LogActivityAsync(int userId, string activityType, string targetType, int targetId, string? description = null)
        {
            try
            {
                var dto = new CreateUserActivityRequestDto
                {
                    UserId = userId,
                    ActivityType = activityType,
                    TargetType = targetType,
                    TargetId = targetId,
                    Description = description
                };

                var entity = _mapper.Map<UserActivity>(dto);
                await _userActivityRepository.CreateAsync(entity);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Lỗi khi ghi log activity cho user {UserId}", userId);

            }
        }

        public async Task<PagedUserActivitiesResponseDto> GetUserActivitiesAsync(
            int userId,
            int page = 1,
            int pageSize = 20,
            string? targetType = null,
            DateTime? fromDate = null,
            DateTime? toDate = null)
        {
            // 1. Lấy activities
            var activities = await _userActivityRepository.GetByUserIdAsync(
                userId, page, pageSize, targetType, fromDate, toDate);

            var totalCount = await _userActivityRepository.CountByUserIdAsync(
                userId, targetType, fromDate, toDate);

            // 2. ← CHỈ lấy Comment IDs
            var commentIds = activities
                .Where(a => a.TargetType == "COMMENT")
                .Select(a => a.TargetId)
                .ToList();

            // 3. ← GỌI Repository để lấy Comment -> RecipeId map
            var commentRecipeMap = await _userActivityRepository.GetCommentRecipeMapAsync(commentIds);

            // 4. Map với AutoMapper
            var activityDtos = _mapper.Map<IEnumerable<UserActivityResponseDto>>(activities).ToList();

            // 5. ← CHỈ gán RecipeId cho COMMENT và RECIPE
            foreach (var dto in activityDtos)
            {
                dto.RecipeId = dto.TargetType switch
                {
                    "RECIPE" => dto.TargetId,
                    "COMMENT" => commentRecipeMap.GetValueOrDefault(dto.TargetId) is var cId && cId > 0 ? cId : null,
                    _ => null // RATING, USER, etc. = null
                };
            }

            return new PagedUserActivitiesResponseDto
            {
                Activities = activityDtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
            };
        }

        public async Task<PagedUserActivitiesResponseDto> GetActivitiesOnMyContentAsync(int userId, int page = 1, int pageSize = 20)
        {
            var activities = await _userActivityRepository.GetActivitiesOnUserContentAsync(userId, page, pageSize);
            var totalCount = await _userActivityRepository.CountActivitiesOnUserContentAsync(userId);

            return new PagedUserActivitiesResponseDto
            {
                Activities = _mapper.Map<IEnumerable<UserActivityResponseDto>>(activities),
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
            };
        }
    }
}
