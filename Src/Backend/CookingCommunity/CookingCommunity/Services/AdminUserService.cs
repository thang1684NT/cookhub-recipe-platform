using AutoMapper;
using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using CookingCommunity.Validator;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    // Services/AdminUserService.cs
    public class AdminUserService : IAdminUserService
    {
        private readonly IAdminUserRepository _repo;
        private readonly IMapper _mapper;
        private readonly CookingCommunityContext _context;

        public AdminUserService(IAdminUserRepository repo, IMapper mapper, CookingCommunityContext context)
        {
            _repo = repo;
            _mapper = mapper;
            _context = context;
        }

        public async Task<ApiResponse<PagedResponse<UserAdminResponse>>> GetUsersAsync(FilterUserRequest filter)
        {
            var result = await _repo.GetUsersAsync(filter);
            var data = _mapper.Map<List<UserAdminResponse>>(result.Data);

            var paged = new PagedResponse<UserAdminResponse>
            {
                Data = data,
                Total = result.Total,
                Page = result.Page,
                PageSize = result.PageSize
            };

            return ApiResponse<PagedResponse<UserAdminResponse>>.Success(paged);
        }

        public async Task<ApiResponse<UserAdminResponse>> UpdateUserAsync(int id, UpdateUserAdminRequest request)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null)
                throw new AppException(ErrorCode.ADMIN_USER_NOT_FOUND);

            if (request.RoleName == "ADMIN")
                throw new AppException(ErrorCode.ADMIN_CANNOT_MODIFY, "Cannot promote user to ADMIN");

            // Không cho sửa admin
            if (user.Role.Name == "ADMIN")
                throw new AppException(ErrorCode.ADMIN_CANNOT_MODIFY);


            // Validation Role
            if (request.RoleName != null)
            {
                var role = await _context.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName);
                if (role == null)
                    throw new AppException(ErrorCode.ADMIN_ROLE_NOT_FOUND);
                user.RoleId = role.Id;
            }

            // Validation Status
            if (request.Status != null && !new[] { "ACTIVE", "INACTIVE", "BANNED" }.Contains(request.Status))
                throw new AppException(ErrorCode.VALIDATION_ERROR, "Invalid status");

            // Validation TrustScore
            if (request.TrustScore.HasValue && (request.TrustScore < 0 || request.TrustScore > 1000))
                throw new AppException(ErrorCode.VALIDATION_ERROR, "TrustScore must be between 0 and 1000");

            _mapper.Map(request, user);
            await _repo.UpdateUserAsync(user);

            var response = _mapper.Map<UserAdminResponse>(user);
            return ApiResponse<UserAdminResponse>.Success(response);
        }

        public async Task<ApiResponse<object>> BanUserAsync(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null)
                throw new AppException(ErrorCode.ADMIN_USER_NOT_FOUND);

            // Không cho admin ban admin khác
            if (user.Role.Name == "ADMIN")
                throw new AppException(ErrorCode.ADMIN_CANNOT_BAN_ADMIN);




            await _repo.BanUserAsync(id);
            return ApiResponse<object>.Success(null, "User banned successfully");
        }



        // Services/AdminUserService.cs

        public async Task<ApiResponse<object>> UnbanUserAsync(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null)
                throw new AppException(ErrorCode.ADMIN_USER_NOT_FOUND);

            if (user.Status != "BANNED")
                throw new AppException(ErrorCode.ADMIN_USER_NOT_BANNED);

            await _repo.UnbanUserAsync(id);
            return ApiResponse<object>.Success(null, "User unbanned successfully");
        }

        public async Task<ApiResponse<object>> HardDeleteUserAsync(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null)
                throw new AppException(ErrorCode.ADMIN_USER_NOT_FOUND);

            // Không cho xóa admin
            if (user.Role.Name == "ADMIN")
                throw new AppException(ErrorCode.ADMIN_CANNOT_DELETE_ADMIN);

            await _repo.HardDeleteUserAsync(id);
            return ApiResponse<object>.Success(null, "User permanently deleted");
        }
    }
}