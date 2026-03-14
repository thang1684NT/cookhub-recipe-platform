using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IUserService
    {
        Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
        Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);
        Task VerifyEmailAsync(VerifyEmailRequestDto dto);
        Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto);
        Task ResendOtpAsync(ResendOtpRequestDto dto);
        Task ForgotPasswordAsync(ForgotPasswordRequestDto dto);
        Task VerifyResetPasswordOtpAsync(VerifyResetPasswordOtpRequestDto dto);
        Task ChangePasswordAsync(int userId, ChangePasswordRequestDto dto);
        
        // User Profile methods
        Task<UserProfileDto> GetUserProfileAsync(int userId, int? viewerId = null);
        Task<UserProfileDto> UpdateUserProfileAsync(int userId, UpdateProfileRequestDto dto);
        Task<string> UploadUserAvatarAsync(int userId, IFormFile avatarFile);
        Task<PagedResponse<UserProfileDto>> GetAllUsersAsync(FilterUserRequest filter, int? viewerId = null);
        
        // User Activity Logs
        Task<PagedResponse<UserActivityLogDto>> GetUserActivityLogsAsync(
            int userId, 
            string? activityType, 
            DateTime? startDate, 
            DateTime? endDate,
            int page, 
            int pageSize);



        Task<UserProfileDto> CreateUserByAdminAsync(CreateUserByAdminRequest request, int adminId);
    }

}

