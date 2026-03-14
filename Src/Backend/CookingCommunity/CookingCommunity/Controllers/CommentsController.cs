using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/comments")]
    [ApiController]
    public class CommentsController : ApiBaseController<CommentsController>
    {
        private readonly ICommentService _commentService;

        public CommentsController(
            ILogger<CommentsController> logger,
            ICommentService commentService) : base(logger)
        {
            _commentService = commentService;
        }

        [Authorize]
        [HttpPost]
        public Task<IActionResult> CreateComment([FromBody] CreateCommentRequestDto dto)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                var result = await _commentService.CreateCommentAsync(userId, dto);
                return ApiResponse<CommentResponseDto>.Success(result, "Comment created successfully");
            });
        }

        [Authorize]
        [HttpDelete("{id}")]
        public Task<IActionResult> DeleteComment(int id)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                await _commentService.DeleteCommentAsync(userId, id);
                return ApiResponse<object>.Success(null, "Comment deleted successfully");
            });
        }
        [AllowAnonymous]
        [HttpGet]
        public Task<IActionResult> GetComments(
    [FromQuery] int recipeId,
    [FromQuery] int? parentId = null)
        {
            return SafeAction(async () =>
            {
                if (recipeId <= 0)
                    throw new AppException(ErrorCode.BAD_REQUEST, "Recipe ID không hợp lệ");

                _logger.LogInformation("Lấy bình luận cho recipe {RecipeId}, parent: {ParentId}", recipeId, parentId);
                var comments = await _commentService.GetCommentsByRecipeAsync(recipeId, parentId);
                return ApiResponse<List<CommentResponseDto>>.Success(comments, "Lấy bình luận thành công");
            });
        }

        [AllowAnonymous]
        [HttpGet("tree")]
        public Task<IActionResult> GetCommentTree([FromQuery] int recipeId)
        {
            return SafeAction(async () =>
            {
                if (recipeId <= 0)
                    throw new AppException(ErrorCode.BAD_REQUEST);

                var tree = await _commentService.GetCommentTreeAsync(recipeId);
                return ApiResponse<List<CommentTreeDto>>.Success(tree, "Lấy cây bình luận thành công");
            });
        }
    }
}