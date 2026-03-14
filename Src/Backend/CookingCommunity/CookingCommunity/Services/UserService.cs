using AutoMapper;
using BCrypt.Net;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Mail;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using static System.Net.WebRequestMethods;
namespace CookingCommunity.Services
{
    public class UserService : IUserService
    {
        private readonly IRecipeFileService _fileService;
        private readonly IUserRepository _userRepository;
        private readonly IMapper _mapper;
        private readonly IConfiguration _configuration;
        private readonly ILogger<UserService> _logger;
        private readonly ITokenService _tokenService;
        public UserService(ITokenService tokenService, IUserRepository userRepository, IMapper mapper,
      IConfiguration configuration, ILogger<UserService> logger, IRecipeFileService fileService)
        {
            _userRepository = userRepository;
            _mapper = mapper;
            _configuration = configuration;
            _logger = logger;
            _tokenService = tokenService;
            _fileService = fileService;
        }


        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto)
        {
            if (dto.Password != dto.ConfirmPassword)
                throw new AppException(ErrorCode.PASSWORD_MISMATCH);

            var existingUser = await _userRepository.GetUserByUsernameAsync(dto.Username);
            if (existingUser != null)
                throw new AppException(ErrorCode.USER_EXISTED);

            var existingEmail = await _userRepository.GetUserByEmailAsync(dto.Email);
            if (existingEmail != null)
                throw new AppException(ErrorCode.Email_EXISTED);

            var user = _mapper.Map<User>(dto);
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
            user.RoleId = 1; // Default role
            user.Status = "INACTIVE"; // Wait for verification

            await _userRepository.AddUserAsync(user);

            // Generate and send OTP
            var otp = GenerateOtp(user.Id, "EMAIL_VERIFICATION");
            await _userRepository.AddOtpAsync(otp);
            await SendOtpEmailAsync(user.Email, otp.OtpCode);

            var response = _mapper.Map<AuthResponseDto>(user);
            response.AccessToken = _tokenService.GenerateJwtToken(user);
            response.RefreshToken = _tokenService.GenerateRefreshToken();
            response.RefreshTokenExpiry = DateTime.Now.AddDays(_configuration.GetValue<int>("Jwt:RefreshTokenExpireDays", 30));

            user.RefreshToken = response.RefreshToken;
            user.RefreshTokenExpiryTime = response.RefreshTokenExpiry;
            await _userRepository.UpdateUserAsync(user);

            return response;
        }

        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
        {
            var user = await _userRepository.GetUserByUsernameOrEmailAsync(dto.UsernameOrEmail);
            if (user == null)
                throw new AppException(ErrorCode.USER_INVALID_CREDENTIALS);
            if (string.IsNullOrEmpty(user.PasswordHash))
                throw new AppException(ErrorCode.USER_INVALID_CREDENTIALS);
            if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                throw new AppException(ErrorCode.USER_INVALID_CREDENTIALS);

            if (user.Status == "INACTIVE")
                throw new AppException(ErrorCode.USER_EMAIL_NOT_VERIFIED);
            if (user.Status == "BANNED")
                throw new AppException(ErrorCode.USER_BANNED);

            // Gọi SP để record login + cộng điểm
            var currentStreak = await _userRepository.RecordLoginStreakAsync(user.Id);

            // Cập nhật LastLogin riêng, không ảnh hưởng trust_score
            await _userRepository.UpdateUserLastLoginAsync(user.Id, DateTime.Now);

            // Cập nhật RefreshToken riêng
            var refreshToken = _tokenService.GenerateRefreshToken();
            var refreshExpiry = DateTime.Now.AddDays(_configuration.GetValue<int>("Jwt:RefreshTokenExpireDays", 30 ));
            await _userRepository.UpdateUserRefreshTokenAsync(user.Id, refreshToken, refreshExpiry);

            // Lấy lại user từ DB để có trust_score mới
            user = await _userRepository.GetUserByIdAsync(user.Id);

            var response = _mapper.Map<AuthResponseDto>(user);
            response.AccessToken = _tokenService.GenerateJwtToken(user);
            response.RefreshToken = refreshToken;
            response.RefreshTokenExpiry = refreshExpiry;

            return response;
        }


        public async Task VerifyEmailAsync(VerifyEmailRequestDto dto)
        {
            var user = await _userRepository.GetUserByEmailAsync(dto.Email);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            var otp = await _userRepository.GetOtpByUserIdAndCodeAsync(user.Id, dto.OtpCode, "EMAIL_VERIFICATION");
            if (otp == null)
                throw new AppException(ErrorCode.OTP_INVALID);

            if (otp.IsUsed == true)
                throw new AppException(ErrorCode.OTP_ALREADY_USED);

            otp.IsUsed = true;
            await _userRepository.UpdateOtpAsync(otp);

            user.Status = "ACTIVE";
            await _userRepository.UpdateUserAsync(user);
        }

   

        private UserOtp GenerateOtp(int userId, string purpose)
        {
            var otpCode = new Random().Next(100000, 999999).ToString(); // 6-digit OTP
            return new UserOtp
            {
                UserId = userId,
                OtpCode = otpCode,
                Purpose = purpose,
                ExpiresAt = DateTime.Now.AddMinutes(10), 
                IsUsed = false
            };
        }

        private async Task SendOtpEmailAsync(string email, string otpCode)
        {
         
            var smtpServer = _configuration["EmailSettings:SmtpServer"];
            var port = _configuration.GetValue<int>("EmailSettings:Port");
            var username = _configuration["EmailSettings:Username"];
            var password = _configuration["EmailSettings:Password"];
            var senderName = _configuration["EmailSettings:SenderName"] ?? "CookHub Community";

            var message = new MailMessage
            {
                From = new MailAddress(username, senderName),
                Subject = "Your OTP Code",
                Body = $"Your OTP code is {otpCode}. It expires in 10 minutes.",
                IsBodyHtml = false
            };
            message.To.Add(email);

            using var smtpClient = new SmtpClient(smtpServer, port)
            {
                Credentials = new NetworkCredential(username, password),
                EnableSsl = true
            };

            try
            {
                await smtpClient.SendMailAsync(message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send OTP email");
                throw new AppException(ErrorCode.EMAIL_SEND_FAILED);
            }
        }
        public async Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto)
        {
            var user = await _userRepository.GetUserByRefreshTokenAsync(dto.RefreshToken);
            if (user == null)
                throw new AppException(ErrorCode.REFRESH_TOKEN_INVALID);

            if (user.RefreshTokenExpiryTime <= DateTime.Now)
                throw new AppException(ErrorCode.REFRESH_TOKEN_EXPIRED);

            // Tạo token mới
            var newAccessToken = _tokenService.GenerateJwtToken(user);
            var newRefreshToken = _tokenService.GenerateRefreshToken();
            var expiry = DateTime.Now.AddDays(_configuration.GetValue<int>("Jwt:RefreshTokenExpireDays", 30));

            user.RefreshToken = newRefreshToken;
            user.RefreshTokenExpiryTime = expiry;
            user.LastLogin = DateTime.Now;
            await _userRepository.UpdateUserAsync(user);

            var response = _mapper.Map<AuthResponseDto>(user);
            response.AccessToken = newAccessToken;
            response.RefreshToken = newRefreshToken;

            response.RefreshTokenExpiry = expiry;

            return response;
        }
        public async Task ResendOtpAsync(ResendOtpRequestDto dto)
        {
            var user = await _userRepository.GetUserByEmailAsync(dto.Email);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            if (user.Status == "ACTIVE")
                throw new AppException(ErrorCode.USER_ALREADY_VERIFIED);

        
            var existingOtp = await _userRepository.GetLatestOtpByUserIdAsync(user.Id, "EMAIL_VERIFICATION");

       
            if (existingOtp != null)
            {
                if (existingOtp.IsUsed == true || existingOtp.ExpiresAt <= DateTime.Now)
                {
             
                    existingOtp.IsUsed = true;
                    await _userRepository.UpdateOtpAsync(existingOtp);
                }
                else
                {
                    _logger.LogInformation($"[ResendOtp] Existing OTP still valid for {dto.Email}, generating new OTP anyway...");
                }
            }

            // ✅ Tạo OTP mới
            var newOtpCode = new Random().Next(100000, 999999).ToString();
            var newOtp = new UserOtp
            {
                UserId = user.Id,
                OtpCode = newOtpCode,
                Purpose = "EMAIL_VERIFICATION",
                ExpiresAt = DateTime.Now.AddMinutes(10),
                IsUsed = false
            };

            await _userRepository.AddOtpAsync(newOtp);

            // ✅ Gửi mail
            await SendOtpEmailAsync(dto.Email, newOtpCode);

            _logger.LogInformation($"[ResendOtp] Sent new OTP {newOtpCode} to {dto.Email}");
        }

        public async Task ForgotPasswordAsync(ForgotPasswordRequestDto dto)
        {
            var user = await _userRepository.GetUserByEmailAsync(dto.Email);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            if (user.Status != "ACTIVE")
                throw new AppException(ErrorCode.USER_EMAIL_NOT_VERIFIED);
            if (!user.LoginProvider.Equals("LOCAL", StringComparison.OrdinalIgnoreCase))
                throw new AppException(ErrorCode.USER_SOCIAL_LOGIN);


            var existingOtp = await _userRepository.GetLatestOtpByUserIdAsync(user.Id, "RESET_PASSWORD");
            if (existingOtp != null)
            {
                existingOtp.IsUsed = true;
                await _userRepository.UpdateOtpAsync(existingOtp);
            }

           
            var otp = GenerateOtp(user.Id, "PASSWORD_RESET");
            await _userRepository.AddOtpAsync(otp);

            await SendOtpEmailAsync(user.Email, otp.OtpCode);
            _logger.LogInformation($"[ForgotPassword] Sent reset OTP {otp.OtpCode} to {user.Email}");
        }

        public async Task VerifyResetPasswordOtpAsync(VerifyResetPasswordOtpRequestDto dto)
        {
            if (dto.NewPassword != dto.ConfirmPassword)
                throw new AppException(ErrorCode.PASSWORD_MISMATCH);

            var user = await _userRepository.GetUserByEmailAsync(dto.Email);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            var otp = await _userRepository.GetLatestOtpByUserIdAsync(user.Id, "PASSWORD_RESET");

            if (otp == null || otp.IsUsed == true || otp.ExpiresAt <= DateTime.Now || otp.OtpCode != dto.OtpCode)
                throw new AppException(ErrorCode.OTP_INVALID);

            // Cập nhật trạng thái OTP
            otp.IsUsed = true;
            await _userRepository.UpdateOtpAsync(otp);

            // Mã hóa mật khẩu mới
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
            await _userRepository.UpdateUserAsync(user);

            _logger.LogInformation($"[ResetPassword] Password updated for user {user.Email}");
        }

        public async Task ChangePasswordAsync(int userId, ChangePasswordRequestDto dto)
        {

            var user = await _userRepository.GetUserByIdAsync(userId);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);
            var isCurrentPasswordValid = BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash);
            if (!isCurrentPasswordValid)
                throw new AppException(ErrorCode.USER_INVALID_CREDENTIALS, "Current password is incorrect");

            // Kiểm tra xác nhận mật khẩu
            if (dto.NewPassword != dto.ConfirmPassword)
                throw new AppException(ErrorCode.PASSWORD_MISMATCH);

            // Hash và cập nhật mật khẩu mới
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
            await _userRepository.UpdateUserAsync(user);
        }

        public async Task<UserProfileDto> GetUserProfileAsync(int userId, int? viewerId = null)
        {
            var user = await _userRepository.GetUserByIdAsync(userId);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            var recipesCount = await _userRepository.GetRecipesCountAsync(userId);
            var followersCount = await _userRepository.GetFollowersCountAsync(userId);
            var followingCount = await _userRepository.GetFollowingCountAsync(userId);
            var isFollowing = false;

            if (viewerId.HasValue && viewerId.Value != userId)
            {
                isFollowing = await _userRepository.IsFollowingAsync(viewerId.Value, userId);
            }

            var userDto = _mapper.Map<UserProfileDto>(user);
            userDto.RecipesCount = recipesCount;
            userDto.FollowersCount = followersCount;
            userDto.FollowingCount = followingCount;
            userDto.IsFollowing = isFollowing;

            return userDto;
        }

        public async Task<UserProfileDto> UpdateUserProfileAsync(int userId, UpdateProfileRequestDto dto)
        {
            var user = await _userRepository.GetUserByIdAsync(userId);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            // Check username uniqueness if changed
            if (!string.IsNullOrEmpty(dto.Username) && dto.Username != user.Username)
            {
                var existingUser = await _userRepository.GetUserByUsernameAsync(dto.Username);
                if (existingUser != null && existingUser.Id != userId)
                    throw new AppException(ErrorCode.USER_EXISTED, "Username already exists");
            }

            // Update user properties
            if (!string.IsNullOrEmpty(dto.FullName))
                user.FullName = dto.FullName;
            if (!string.IsNullOrEmpty(dto.Username))
                user.Username = dto.Username;
            if (!string.IsNullOrEmpty(dto.Gender))
                user.Gender = dto.Gender;
            if (dto.DateOfBirth.HasValue)
                user.DateOfBirth = dto.DateOfBirth.Value;
            if (dto.Bio != null)
                user.Bio = dto.Bio;
            if (dto.AvatarUrl != null)
                user.AvatarUrl = dto.AvatarUrl;

            await _userRepository.UpdateUserAsync(user);

            // Return updated profile
            return await GetUserProfileAsync(userId, userId);
        }
        public async Task<string> UploadUserAvatarAsync(int userId,IFormFile avatarFile)
        {
            var user = await _userRepository.GetUserByIdAsync(userId);
            if (user == null)
                throw new AppException(ErrorCode.USER_NOT_FOUND);

            // Delete old avatar if exists
            if (!string.IsNullOrEmpty(user.AvatarUrl))
            {
                _fileService.DeleteFile(user.AvatarUrl);
            }

            // Upload new avatar using existing file service
            var avatarUrl = await _fileService.UploadFileAsync(avatarFile, "avatars", $"avatar-{userId}");

           
            user.AvatarUrl = avatarUrl;
            await _userRepository.UpdateUserAsync(user);

            return avatarUrl;
        }

        public async Task<PagedResponse<UserProfileDto>> GetAllUsersAsync(FilterUserRequest filter, int? viewerId = null)
        {
            var (users, total) = await _userRepository.GetUsersAsync(filter);
            var userDtos = _mapper.Map<List<UserProfileDto>>(users);

            foreach (var dto in userDtos)
            {
                dto.RecipesCount = await _userRepository.GetRecipesCountAsync(dto.Id);
                dto.FollowersCount = await _userRepository.GetFollowersCountAsync(dto.Id);
                dto.FollowingCount = await _userRepository.GetFollowingCountAsync(dto.Id);
                if (viewerId.HasValue && viewerId.Value != dto.Id)
                {
                    dto.IsFollowing = await _userRepository.IsFollowingAsync(viewerId.Value, dto.Id);
                }
            }

            return new PagedResponse<UserProfileDto>
            {
                Data = userDtos,
                Total = total,
                Page = filter.Page,
                PageSize = filter.PageSize
            };
        }
        // log checkpoint 
        public async Task<PagedResponse<UserActivityLogDto>> GetUserActivityLogsAsync(
            int userId, 
            string? activityType, 
            DateTime? startDate, 
            DateTime? endDate,
            int page, 
            int pageSize)
        {
            var (logs, total) = await _userRepository.GetUserActivityLogsAsync(
                userId, activityType, startDate, endDate, page, pageSize);

            var logDtos = _mapper.Map<List<UserActivityLogDto>>(logs);

            return new PagedResponse<UserActivityLogDto>
            {
                Data = logDtos,
                Total = total,
                Page = page,
                PageSize = pageSize
            };
        }



        public async Task<UserProfileDto> CreateUserByAdminAsync(CreateUserByAdminRequest request, int adminId)
        {
            // Kiểm tra quyền admin (nếu cần chặt hơn)
            var admin = await _userRepository.GetUserByIdAsync(adminId);
            if (admin == null || admin.RoleId != 3) // 3 = ADMIN
                throw new AppException(ErrorCode.UNAUTHORIZED, "Chỉ Admin mới được tạo user");

            var exists = await _userRepository.CheckUsernameOrEmailExistsAsync(request.Username, request.Email);
            if (exists)
                throw new AppException(ErrorCode.USER_EXISTED, "Username hoặc email đã tồn tại");


            if (request.Password != request.ConfirmPassword)
                throw new AppException(ErrorCode.PASSWORD_MISMATCH, "Mật khẩu và xác nhận mật khẩu không khớp");

            var user = new User
            {
                Username = request.Username,
                Email = request.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                FullName = request.FullName,
                Gender = request.Gender,
                DateOfBirth = request.DateOfBirth,
                Bio = request.Bio,
                RoleId = request.RoleId,
                Level = request.Level,
                TrustScore = request.TrustScore,
                Status = request.Status,
                CreatedAt = DateTime.Now,
                LoginProvider = "LOCAL"
            };

            await _userRepository.AddUserByAdminAsync(user);

            return _mapper.Map<UserProfileDto>(user);
        }
    }
}
