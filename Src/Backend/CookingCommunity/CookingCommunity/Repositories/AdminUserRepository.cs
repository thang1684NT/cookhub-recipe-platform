using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;
namespace CookingCommunity.Repositories
{
    public class AdminUserRepository : IAdminUserRepository
    {
        private readonly CookingCommunityContext _context;

        public AdminUserRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<PagedResponse<User>> GetUsersAsync(FilterUserRequest filter)
        {
            var query = _context.Users
                .Include(u => u.Role)
                .AsQueryable();

            if (!string.IsNullOrEmpty(filter.Search))
            {
                var search = filter.Search.ToLower();
                query = query.Where(u =>
                    u.Username.ToLower().Contains(search) ||
                    u.Email.ToLower().Contains(search) ||
                    (u.FullName != null && u.FullName.ToLower().Contains(search)));
            }

            if (!string.IsNullOrEmpty(filter.Role))
                query = query.Where(u => u.Role.Name == filter.Role);

            if (!string.IsNullOrEmpty(filter.Status))
                query = query.Where(u => u.Status == filter.Status);

            var total = await query.CountAsync();

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Skip((filter.Page - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToListAsync();

            return new PagedResponse<User>
            {
                Data = users,
                Total = total,
                Page = filter.Page,
                PageSize = filter.PageSize
            };
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            return await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Id == id);
        }

        public async Task UpdateUserAsync(User user)
        {
            _context.Users.Update(user);
            await _context.SaveChangesAsync();
        }

        public async Task BanUserAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user != null)
            {
                user.Status = "BANNED";
                await _context.SaveChangesAsync();
            }
        }


        public async Task HardDeleteUserAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user != null)

            {
                _context.Users.Remove(user);
                await _context.SaveChangesAsync();
            }
        }


        public async Task UnbanUserAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user != null)
            {
                user.Status = "ACTIVE";
                await _context.SaveChangesAsync();
            }
        }


    }
}