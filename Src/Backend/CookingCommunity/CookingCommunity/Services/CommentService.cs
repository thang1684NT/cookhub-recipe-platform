using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using FluentValidation;

namespace CookingCommunity.Services
{
    public class CommentService : ICommentService
    {
        private readonly ICommentRepository _commentRepository;
        private readonly IMapper _mapper;
        private readonly IValidator<CreateCommentRequestDto> _createValidator;
        private readonly INotificationEventService _notificationEventService;
        private readonly IRecipeRepository _recipeRepository;
        private readonly IActivityLoggerService _activityLogger;

        public CommentService(
            ICommentRepository commentRepository,
            IMapper mapper,
               IRecipeRepository recipeRepository,
            IValidator<CreateCommentRequestDto> createValidator,
             IActivityLoggerService activityLogger,
            INotificationEventService notificationEventService)
        {
            _commentRepository = commentRepository;
            _mapper = mapper;
            _createValidator = createValidator;
            _notificationEventService = notificationEventService;
            _activityLogger = activityLogger;
            _recipeRepository = recipeRepository;
        }

        public async Task<CommentResponseDto> CreateCommentAsync(int userId, CreateCommentRequestDto dto)
        {
            var validationResult = await _createValidator.ValidateAsync(dto);
            if (!validationResult.IsValid)
            {
                throw new AppException(ErrorCode.VALIDATION_ERROR, string.Join("; ", validationResult.Errors.Select(e => e.ErrorMessage)));
            }

            if (!await _commentRepository.RecipeExistsAsync(dto.RecipeId))
            {
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);
            }

            if (dto.ParentId.HasValue)
            {
                var parent = await _commentRepository.GetCommentByIdAsync(dto.ParentId.Value);
                if (parent == null || parent.RecipeId != dto.RecipeId)
                {
                    throw new AppException(ErrorCode.COMMENT_INVALID_PARENT);
                }
            }

            var comment = _mapper.Map<Comment>(dto);
            comment.UserId = userId;
            comment.CreatedAt = DateTime.Now;

            await _commentRepository.AddCommentAsync(comment);

            // Reload with user for response
            var createdComment = await _commentRepository.GetCommentByIdAsync(comment.Id);
            var recipe = await _recipeRepository.GetRecipeByIdAsync(dto.RecipeId);
            if (recipe != null)
            {
                await _activityLogger.LogCommentAddedAsync(
                    userId: userId,
                    commentId: createdComment.Id,
                    recipeId: dto.RecipeId,
                    recipeTitle: recipe.Title
                );
            }
            await TriggerNotificationsAsync(userId, dto);
            return _mapper.Map<CommentResponseDto>(createdComment);
        }

        private Task TriggerNotificationsAsync(int commenterId, CreateCommentRequestDto dto)
        {
            if (dto.ParentId.HasValue)
            {
                return _notificationEventService.NotifyCommentRepliedAsync(commenterId, dto.ParentId.Value, dto.Content);
            }

            return _notificationEventService.NotifyRecipeCommentedAsync(commenterId, dto.RecipeId, dto.Content);
        }

        public async Task DeleteCommentAsync(int userId, int commentId)
        {
            var comment = await _commentRepository.GetCommentByIdAsync(commentId);
            if (comment == null)
            {
                throw new AppException(ErrorCode.COMMENT_NOT_FOUND);
            }

            if (comment.UserId != userId)
            {
                throw new AppException(ErrorCode.COMMENT_FORBIDDEN_DELETE);
            }

            await _commentRepository.DeleteCommentAsync(comment);
        }
        public async Task<List<CommentResponseDto>> GetCommentsByRecipeAsync(int recipeId, int? parentId = null)
        {
            if (!await _commentRepository.RecipeExistsAsync(recipeId))
                throw new AppException(ErrorCode.RECIPE_NOT_FOUND);

            var comments = await _commentRepository.GetCommentsByRecipeAsync(recipeId, parentId);
            return _mapper.Map<List<CommentResponseDto>>(comments);
        }
        public async Task<List<CommentTreeDto>> GetCommentTreeAsync(int recipeId)
        {
            var allComments = await _commentRepository.GetAllCommentsByRecipeAsync(recipeId);
            var mapped = _mapper.Map<List<CommentTreeDto>>(allComments); 

            var lookup = mapped.ToLookup(c => c.ParentId);
            foreach (var comment in mapped)
            {
                comment.Replies = lookup[comment.Id].ToList();
            }

            return mapped.Where(c => c.ParentId == null).ToList();
        }
    }
}
