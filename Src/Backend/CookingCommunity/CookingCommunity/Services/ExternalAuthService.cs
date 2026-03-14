using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace CookingCommunity.Services
{
    public class ExternalAuthService : IExternalAuthService
    {
        private readonly IUserRepository _userRepository;
        private readonly IMapper _mapper;
        private readonly IConfiguration _configuration;
        private readonly ILogger<ExternalAuthService> _logger;
        private readonly ITokenService _tokenService;
        public ExternalAuthService(
            IUserRepository userRepository,
            IMapper mapper,
            IConfiguration configuration,
            ILogger<ExternalAuthService> logger,
            ITokenService tokenService)
        {
            _tokenService = tokenService;
            _userRepository = userRepository;
            _mapper = mapper;
            _configuration = configuration;
            _logger = logger;
        }

        /// <summary>
        /// Xử lý login từ external provider (Google/GitHub)
        /// </summary>
        public async Task<ExternalAuthResponseDto> HandleExternalLoginAsync(
      string provider,
      string email,
      string fullName,
      string providerUserId,
      string? avatarUrl,
      HttpContext context)
        {
            _logger.LogInformation("Processing {Provider} login for {Email}", provider, email);

            // BƯỚC 1: Kiểm tra user đã liên kết provider này chưa
            var existingExternalUser = await _userRepository
                .GetUserByProviderAndUserIdAsync(provider, providerUserId);

            if (existingExternalUser != null)
            {
                // ✅ Kiểm tra banned ngay cả khi đã liên kết
                if (existingExternalUser.Status == "BANNED")
                {
                    _logger.LogWarning("Banned user {UserId} attempted login via {Provider}",
                        existingExternalUser.Id, provider);
                    throw new AppException(ErrorCode.USER_BANNED);
                }

                // Cập nhật avatar nếu chưa có hoặc có avatar mới từ provider
                if (!string.IsNullOrEmpty(avatarUrl) && string.IsNullOrEmpty(existingExternalUser.AvatarUrl))
                {
                    existingExternalUser.AvatarUrl = avatarUrl;
                    await _userRepository.UpdateUserProviderAsync(existingExternalUser);
                    _logger.LogInformation("Updated avatar for existing external user {UserId}", existingExternalUser.Id);
                }

                _logger.LogInformation("Found existing external user {UserId}",
                    existingExternalUser.Id);
                return await ProcessLogin(existingExternalUser, provider);
            }

            // BƯỚC 2: Kiểm tra theo Email (merge với local nếu có)
            var existingLocalUser = await _userRepository.GetUserByEmailAsync(email);

            if (existingLocalUser != null)
            {
                // ✅ QUAN TRỌNG: Kiểm tra status trước khi merge
                if (existingLocalUser.Status == "BANNED")
                {
                    _logger.LogWarning("Banned user {UserId} with email {Email} attempted {Provider} login",
                        existingLocalUser.Id, email, provider);
                    throw new AppException(ErrorCode.USER_BANNED);
                }

                // ✅ Chỉ active nếu đang INACTIVE, giữ nguyên các status khác
                if (existingLocalUser.Status == "INACTIVE")
                {
                    existingLocalUser.Status = "ACTIVE";
                    _logger.LogInformation("Activated inactive user {UserId} via {Provider}",
                        existingLocalUser.Id, provider);
                }

                // Merge: Cập nhật provider info
                existingLocalUser.LoginProvider = provider;
                existingLocalUser.ProviderUserId = providerUserId;
                existingLocalUser.FullName = fullName ?? existingLocalUser.FullName;
                // Chỉ cập nhật avatar nếu chưa có hoặc nếu có avatar mới từ provider
                if (!string.IsNullOrEmpty(avatarUrl) && string.IsNullOrEmpty(existingLocalUser.AvatarUrl))
                {
                    existingLocalUser.AvatarUrl = avatarUrl;
                }
                existingLocalUser.LastLogin = DateTime.Now;

                await _userRepository.UpdateUserProviderAsync(existingLocalUser);

                _logger.LogInformation("Merged external login for user {UserId} with {Provider}",
                    existingLocalUser.Id, provider);
                return await ProcessLogin(existingLocalUser, provider);
            }

            // BƯỚC 3: Tạo user mới
            var newUser = new User
            {
                Username = email.Split('@')[0],
                Email = email,
                FullName = fullName,
                AvatarUrl = avatarUrl, 
                LoginProvider = provider,
                ProviderUserId = providerUserId,
                RoleId = 1,
                Status = "ACTIVE", 
                Level = "VERIFIED",
                TrustScore = 0,
                CreatedAt = DateTime.Now,
                LastLogin = DateTime.Now
            };

            await _userRepository.AddUserAsync(newUser);
            _logger.LogInformation("Created new user {UserId} via {Provider}",
                newUser.Id, provider);

            return await ProcessLogin(newUser, provider);
        }

        private async Task<ExternalAuthResponseDto> ProcessLogin(User user, string provider)
        {
            if (user.Status == "BANNED")
                throw new AppException(ErrorCode.USER_BANNED);

            //  Record login streak + trust score
            var currentStreak = await _userRepository.RecordLoginStreakAsync(user.Id);

            // 2Update last login (không ảnh hưởng streak)
            await _userRepository.UpdateUserLastLoginAsync(user.Id, DateTime.Now);

            // 3 Tạo token
            var response = _mapper.Map<ExternalAuthResponseDto>(user);
            response.Provider = provider;
            response.AccessToken = _tokenService.GenerateJwtToken(user);
            response.RefreshToken = _tokenService.GenerateRefreshToken();
            response.RefreshTokenExpiry = DateTime.Now.AddDays(
                _configuration.GetValue<int>("Jwt:RefreshTokenExpireDays", 30));

            // 4️⃣ Lưu refresh token riêng
            await _userRepository.UpdateUserRefreshTokenAsync(
                user.Id, response.RefreshToken, response.RefreshTokenExpiry
            );

            return response;
        }



    }
}