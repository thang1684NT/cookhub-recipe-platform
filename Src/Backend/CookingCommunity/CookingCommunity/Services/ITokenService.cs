using CookingCommunity.Models;

namespace CookingCommunity.Services
{
    public interface ITokenService
    {
        string GenerateJwtToken(User user);
        string GenerateRefreshToken();
    }
}
