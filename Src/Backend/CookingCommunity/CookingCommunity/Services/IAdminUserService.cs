using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IAdminUserService
    {
        Task<ApiResponse<PagedResponse<UserAdminResponse>>> GetUsersAsync(FilterUserRequest filter);
        Task<ApiResponse<UserAdminResponse>> UpdateUserAsync(int id, UpdateUserAdminRequest request);
        Task<ApiResponse<object>> BanUserAsync(int id);

        Task<ApiResponse<object>> UnbanUserAsync(int id);
        Task<ApiResponse<object>> HardDeleteUserAsync(int id);
    }
}
