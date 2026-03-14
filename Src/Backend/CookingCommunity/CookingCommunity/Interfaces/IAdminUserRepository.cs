using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IAdminUserRepository
    {
        Task<PagedResponse<User>> GetUsersAsync(FilterUserRequest filter);
        Task<User?> GetUserByIdAsync(int id);
        Task UpdateUserAsync(User user);
        Task BanUserAsync(int id);


        Task HardDeleteUserAsync(int id);
        Task UnbanUserAsync(int id);
    }
}
