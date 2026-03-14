using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
    {

        [Route("api/auth")]
        public class AuthController : ApiBaseController<AuthController>
        {
            private readonly IUserService _userService;

            public AuthController(ILogger<AuthController> logger, IUserService userService) : base(logger)
            {
                _userService = userService;
            }

            [HttpPost("register")]
            public Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
            {
                return SafeAction(async () =>
                {
                    var result = await _userService.RegisterAsync(dto);
                    return ApiResponse<AuthResponseDto>.Success(result, "Registration successful. Please verify your email.");
                });
            }

            [HttpPost("login")]
            public Task<IActionResult> Login([FromBody] LoginRequestDto dto)
            {
                return SafeAction(async () =>
                {
                    var result = await _userService.LoginAsync(dto);
                    return ApiResponse<AuthResponseDto>.Success(result, "Login successful");
                });
            }

            [HttpPost("verify-email")]
            public Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequestDto dto)
            {
                return SafeAction(async () =>
                {
                    await _userService.VerifyEmailAsync(dto);
                    return ApiResponse<object>.Success(null, "Email verified successfully");
                });
            }

        [HttpPost("refresh-token")]
        public Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequestDto dto)
        {
            return SafeAction(async () =>
            {
                var result = await _userService.RefreshTokenAsync(dto);
                return ApiResponse<AuthResponseDto>.Success(result, "Token refreshed successfully");
            });
        }
        [HttpPost("resend-otp")]
        [AllowAnonymous]
        public Task<IActionResult> ResendOtp([FromBody] ResendOtpRequestDto dto)
        {
            return SafeAction(async () =>
            {
                await _userService.ResendOtpAsync(dto);
                return ApiResponse<object>.Success(null, "OTP resent successfully.");
            });
        }

        [HttpPost("forgot-password")]
        public Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequestDto dto)
        {
            return SafeAction(async () =>
            {
                await _userService.ForgotPasswordAsync(dto);
                return ApiResponse<object>.Success(null, "OTP sent to your email.");
            });
        }

        [HttpPost("verify-reset-password")]
        public Task<IActionResult> VerifyResetPassword([FromBody] VerifyResetPasswordOtpRequestDto dto)
        {
            return SafeAction(async () =>
            {
                await _userService.VerifyResetPasswordOtpAsync(dto);
                return ApiResponse<object>.Success(null, "Password reset successfully.");
            });
        }

        [Authorize]
        [HttpPost("change-password")]
        public Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequestDto dto)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                await _userService.ChangePasswordAsync(userId, dto);
                return ApiResponse<object>.Success(null, "Password changed successfully.");
            });
        }

        [Authorize]
        [HttpGet("me")]
        public Task<IActionResult> GetMe()
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _userService.GetUserProfileAsync(userId, userId);
                return ApiResponse<UserProfileDto>.Success(result, "User retrieved successfully");
            });
        }


    }
}
