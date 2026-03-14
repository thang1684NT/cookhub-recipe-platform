using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IExternalAuthService
    {

        Task<ExternalAuthResponseDto> HandleExternalLoginAsync(
            string provider,
            string email,
            string fullName,
            string providerUserId,
            string? avatarUrl,
            HttpContext context);
    }
}

