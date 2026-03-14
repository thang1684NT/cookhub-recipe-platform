using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Repositories
{
    public class CommentRepository : ICommentRepository
    {
        private readonly CookingCommunityContext _context;

        public CommentRepository(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<Comment?> GetCommentByIdAsync(int commentId)
        {
            return await _context.Comments
                .Include(c => c.User)
                .FirstOrDefaultAsync(c => c.Id == commentId);
        }

        public async Task AddCommentAsync(Comment comment)
        {
            await _context.Comments.AddAsync(comment);
            await _context.SaveChangesAsync();
        }

        public async Task DeleteCommentAsync(Comment comment)
        {
            _context.Comments.Remove(comment);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> CommentExistsAsync(int commentId)
        {
            return await _context.Comments.AnyAsync(c => c.Id == commentId);
        }

        public async Task<bool> RecipeExistsAsync(int recipeId)
        {
            return await _context.Recipes.AnyAsync(r => r.Id == recipeId);
        }

        public async Task<List<Comment>> GetCommentsByRecipeAsync(int recipeId, int? parentId = null)
        {
            var query = _context.Comments
                .Include(c => c.User)
                .Where(c => c.RecipeId == recipeId);

            if (parentId.HasValue)
                query = query.Where(c => c.ParentId == parentId.Value);
         
            return await query
                .OrderBy(c => c.CreatedAt)
                .ToListAsync();
        }
        public async Task<List<Comment>> GetAllCommentsByRecipeAsync(int recipeId)
        {
            return await _context.Comments
                .Include(c => c.User)
                .Where(c => c.RecipeId == recipeId)
                .OrderBy(c => c.CreatedAt)
                .ToListAsync();
        }
    }
}
