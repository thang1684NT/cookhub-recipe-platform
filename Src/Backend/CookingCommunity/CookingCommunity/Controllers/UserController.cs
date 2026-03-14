using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/users")]
    [ApiController]
    public class UserController : ApiBaseController<UserController>
    {
        private readonly IUserService _userService;
        private readonly IAdminUserService _service;
        private readonly IRecipeService _recipeService;

        public UserController(
            ILogger<UserController> logger, 
            IUserService userService, 
            IAdminUserService service,
            IRecipeService recipeService) : base(logger)
        {
            _userService = userService;
            _service = service;
            _recipeService = recipeService;
        }

   
        // Lấy thông tin user hiện tại (đã đăng nhập)
    
        [Authorize]
        [HttpGet("me")]
        public Task<IActionResult> GetCurrentUser()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _userService.GetUserProfileAsync(userId, userId);
                return ApiResponse<UserProfileDto>.Success(result, "User profile retrieved successfully");
            });
        }

        // Lấy thông tin user theo ID
        
        [Authorize]
        [HttpGet("{id}")]
        public Task<IActionResult> GetUserById(int id)
        {
            return SafeAction(async () =>
            {
                var viewerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _userService.GetUserProfileAsync(id, viewerId);
                return ApiResponse<UserProfileDto>.Success(result, "User profile retrieved successfully");
            });
        }

      
        // Cập nhật profile của user hiện tại
        
        [Authorize]
        [HttpPut("me")]
        public Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequestDto dto)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _userService.UpdateUserProfileAsync(userId, dto);
                return ApiResponse<UserProfileDto>.Success(result, "Profile updated successfully");
            });
        }

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetUsers([FromQuery] FilterUserRequest filter)
        {
            return await SafeAction(async () =>
            {
                var userId = 0;
                var claim = User.FindFirst(ClaimTypes.NameIdentifier);
                if (claim != null) int.TryParse(claim.Value, out userId);

                var result = await _userService.GetAllUsersAsync(filter, userId > 0 ? userId : null);
                return ApiResponse<PagedResponse<UserProfileDto>>.Success(result);
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(int id, UpdateUserAdminRequest request)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.UpdateUserAsync(id, request);
                return result;
            });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> BanUser(int id)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.BanUserAsync(id);
                return result;
            });
        }


        [HttpPatch("{id}/unban")]
        public async Task<IActionResult> UnbanUser(int id)
            => await SafeAction(async () => await _service.UnbanUserAsync(id));

        [HttpDelete("{id}/hard")]
        public async Task<IActionResult> HardDeleteUser(int id)
            => await SafeAction(async () => await _service.HardDeleteUserAsync(id));

        /// <summary>
        /// Lấy danh sách công thức của một user

        [Authorize]
        [HttpGet("{userId}/recipes")]
        public Task<IActionResult> GetUserRecipes(int userId, [FromQuery] string? status = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var viewerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _recipeService.GetMyRecipesAsync(userId, status, page, pageSize, viewerId);
                return ApiResponse<RecipeListResponseDto>.Success(result, "User recipes retrieved successfully");
            });
        }

        /// <summary>
        /// Lấy danh sách công thức yêu thích của một user
        /// </summary>
        [Authorize]
        [HttpGet("{userId}/favorites")]
        public Task<IActionResult> GetUserFavorites(int userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var viewerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                // TODO: Call favorite service to get user's favorite recipes
                // For now, return empty list
                return ApiResponse<object>.Success(new { items = new List<object>(), total = 0 }, "User favorites retrieved successfully");
            });
        }

        [Authorize]
        [HttpPost("me/avatar")]
        [Consumes("multipart/form-data")]
        public Task<IActionResult> UploadAvatar(IFormFile avatarFile)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var avatarUrl = await _userService.UploadUserAvatarAsync(userId, avatarFile);
                return ApiResponse<object>.Success(new { avatarUrl }, "Avatar uploaded successfully");
            });
        }

        /// <summary>
        /// Lấy lịch sử hoạt động (checkpoint) của user
        /// </summary>
        [Authorize]
        [HttpGet("{userId}/activity-logs")]
        public Task<IActionResult> GetUserActivityLogs(
            int userId,
            [FromQuery] string? activityType = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            return SafeAction(async () =>
            {
                var result = await _userService.GetUserActivityLogsAsync(
                    userId, activityType, startDate, endDate, page, pageSize);
                return ApiResponse<PagedResponse<UserActivityLogDto>>.Success(result, "Activity logs retrieved successfully");
            });
        }





        
        [HttpPost("admin/create")]
        [Authorize(Policy = "AdminOrModerator")] 
        public async Task<IActionResult> CreateUserByAdmin([FromBody] CreateUserByAdminRequest request)
        {
            return await SafeAction(async () =>
            {
                var adminId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

                var createdUser = await _userService.CreateUserByAdminAsync(request, adminId);

                return ApiResponse<UserProfileDto>.Success(createdUser, "Tạo user thành công");
            });
        }

    }
}