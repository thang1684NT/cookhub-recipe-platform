using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface ICommentService
    {
        Task<CommentResponseDto> CreateCommentAsync(int userId, CreateCommentRequestDto dto);
        Task DeleteCommentAsync(int userId, int commentId);
      
        Task<List<CommentResponseDto>> GetCommentsByRecipeAsync(int recipeId, int? parentId = null);
        Task<List<CommentTreeDto>> GetCommentTreeAsync(int recipeId);
    }
}
