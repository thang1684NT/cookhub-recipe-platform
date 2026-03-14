using CookingCommunity.Models;

namespace CookingCommunity.DTO.Response
{
    public class AuthResponseDto
    {
        public string AccessToken { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public DateTime RefreshTokenExpiry { get; set; }
        public UserDto User { get; set; } = new UserDto();
    }
}
