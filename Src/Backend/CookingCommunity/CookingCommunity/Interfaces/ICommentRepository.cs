using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface ICommentRepository
    {
        Task<Comment?> GetCommentByIdAsync(int commentId);
        Task AddCommentAsync(Comment comment);
        Task DeleteCommentAsync(Comment comment);
        Task<bool> CommentExistsAsync(int commentId);
        Task<bool> RecipeExistsAsync(int recipeId);

        Task<List<Comment>> GetCommentsByRecipeAsync(int recipeId, int? parentId = null);
        Task<List<Comment>> GetAllCommentsByRecipeAsync(int recipeId);
    }
}
