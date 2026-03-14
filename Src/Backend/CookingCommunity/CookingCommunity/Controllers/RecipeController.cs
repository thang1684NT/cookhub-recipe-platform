
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;
using System.Net.Http;
using CookingCommunity.Services;

namespace CookingCommunity.Controllers
{
    [Route("api/recipes")]
    [ApiController]
    [Authorize]
    public class RecipeController : ApiBaseController<RecipeController>
    {
        private readonly IRecipeService _recipeService;
        private readonly IAdminRecipeService _adminRecipeService;
        private readonly IHttpContextAccessor _httpContext;
        private readonly IRecipeFormService _recipeFormService;
        public RecipeController(
         ILogger<RecipeController> logger,
         IRecipeService recipeService,
         IAdminRecipeService adminRecipeService,
         IHttpContextAccessor httpContext,
         IRecipeFormService recipeFormService) : base(logger)
        {
            _recipeService = recipeService;
            _adminRecipeService = adminRecipeService;
            _httpContext = httpContext;
            _recipeFormService = recipeFormService;
        }


        [HttpPost]
        public Task<IActionResult> CreateRecipe([FromForm] CreateRecipeRequestDto request)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                _recipeFormService.PopulateCreateRecipeRequest(Request, request);

                var result = await _recipeService.CreateRecipeAsync(request, userId);
                return ApiResponse<RecipeResponseDto>.Success(result, "Recipe created successfully");
            });
        }


        [HttpPut("{recipeId}")]
        public Task<IActionResult> UpdateRecipe(int recipeId, [FromForm] UpdateRecipeRequestDto request)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                _recipeFormService.PopulateUpdateRecipeRequest(Request, request);

                var result = await _recipeService.UpdateRecipeAsync(recipeId, request, userId);
                return ApiResponse<RecipeResponseDto>.Success(result, "Recipe updated successfully");
            });
        }


        [HttpDelete("{recipeId}")]
        public Task<IActionResult> DeleteRecipe(int recipeId)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                await _recipeService.DeleteRecipeAsync(recipeId, userId);
                return ApiResponse<object>.Success(null, "Recipe deleted successfully");
            });
        }

        [HttpGet("{recipeId}")]
        [AllowAnonymous]
        public Task<IActionResult> GetRecipeById(int recipeId)
        {
            return SafeAction(async () =>
            {
                int? userId = null;
                if (User.Identity?.IsAuthenticated == true)
                {
                    userId = GetCurrentUserId();
                }
                var result = await _recipeService.GetRecipeByIdAsync(recipeId, userId);
                return ApiResponse<RecipeResponseDto>.Success(result, "Recipe retrieved successfully");
            });
        }

        [HttpGet("my-recipes")]
        public Task<IActionResult> GetMyRecipes([FromQuery] string? status = null, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var result = await _recipeService.GetMyRecipesAsync(userId, status, pageNumber, pageSize, userId);
                return ApiResponse<RecipeListResponseDto>.Success(result, "Recipes retrieved successfully");
            });
        }


        [HttpPost("{recipeId}/submit")]
        public Task<IActionResult> SubmitRecipeForApproval(int recipeId, [FromBody] SubmitRecipeRequestDto? request = null)
        {
            return SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                var result = await _recipeService.SubmitRecipeForApprovalAsync(recipeId, userId);

                var message = result.Status == "APPROVED"
                    ? "Recipe auto-approved successfully (Trusted User)"
                    : "Recipe submitted for approval successfully";

                return ApiResponse<RecipeResponseDto>.Success(result, message);
            });
        }


        [HttpGet]
        [AllowAnonymous]
        public Task<IActionResult> GetRecipes(
            [FromQuery] string? search = null,
            [FromQuery] int? countryId = null,
            [FromQuery] string? difficulty = null,
            [FromQuery] int? categoryId = null,
            [FromQuery] int? tagId = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                int? userId = null;
                if (User.Identity?.IsAuthenticated == true)
                {
                    var userIdValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    if (int.TryParse(userIdValue, out var parsedUserId))
                    {
                        userId = parsedUserId;
                    }
                }

                var result = await _recipeService.GetRecipesAsync(search, countryId, difficulty, categoryId, tagId, sortBy, page, pageSize, userId);
                return ApiResponse<RecipeListResponseDto>.Success(result, "Recipes retrieved successfully");
            });
        }

        [HttpGet("top")]
        [AllowAnonymous]
        public Task<IActionResult> GetTopRecipes(
            [FromQuery] string? sortBy = null,
            [FromQuery] int limit = 10)
        {
            return SafeAction(async () =>
            {
                int? viewerId = null;
                if (User.Identity?.IsAuthenticated == true)
                {
                    var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    if (int.TryParse(userIdClaim, out var parsed))
                    {
                        viewerId = parsed;
                    }
                }

                var result = await _recipeService.GetTopRecipesAsync(sortBy, limit, viewerId);
                return ApiResponse<List<RecipeSummaryDto>>.Success(result, "Top recipes retrieved successfully");
            });
        }
        protected int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Invalid user token");
            }
            return userId;
        }

        protected int CurrentUserId => int.Parse(_httpContext.HttpContext!.User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

        [HttpGet("admin")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetAdminRecipes(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            return await SafeAction(async () =>
                await _adminRecipeService.GetAdminRecipesAsync(search, status, fromDate, toDate, page, pageSize));
        }

        [HttpGet("admin/{id}")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetAdminRecipeDetail(int id)
        {
            return await SafeAction(async () => await _adminRecipeService.GetRecipeDetailAsync(id));
        }

        [HttpPost("admin/{id}/approve")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> ApproveRecipe(int id)
        {
            return await SafeAction(async () => await _adminRecipeService.ApproveRecipeAsync(id, CurrentUserId));
        }

        [HttpPost("admin/{id}/reject")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> RejectRecipe(int id, [FromBody] CreateApproveRejectRequest request)
        {
            return await SafeAction(async () => await _adminRecipeService.RejectRecipeAsync(id, CurrentUserId, request));
        }

        [HttpDelete("admin/{id}")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> DeleteRecipeByAdmin(int id)
        {
            return await SafeAction(async () => await _adminRecipeService.DeleteRecipeAsync(id));
        }

        [HttpPost("{id}/hide")]
        public async Task<IActionResult> HideRecipe(int id)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                await _recipeService.HideRecipeAsync(id, userId);
                return ApiResponse<object>.Success(null, "Recipe hidden successfully");
            });
        }

        [HttpPost("{id}/unhide")]
        public async Task<IActionResult> UnhideRecipe(int id)
        {
            return await SafeAction(async () =>
            {
                var userId = GetCurrentUserId();
                await _recipeService.UnhideRecipeAsync(id, userId);
                return ApiResponse<object>.Success(null, "Recipe unhidden successfully");
            });
        }

        [HttpGet("admin/{id}/hide")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> HideRecipeByAdmin(int id, [FromBody] CreateApproveRejectRequest request)
        {
            return await SafeAction(async () => await _adminRecipeService.HideRecipeAsync(id, CurrentUserId, request.Reason));
        }

        [HttpGet("admin/approval-history")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetApprovalHistory(
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10,
    [FromQuery] string? search = null,
    [FromQuery] DateTime? fromDate = null,
    [FromQuery] DateTime? toDate = null,
    [FromQuery] string? action = null)
        {
            return await SafeAction(async () =>
                await _adminRecipeService.GetAdminApprovalHistoryAsync(page, pageSize, search, fromDate, toDate, action));
        }
        [HttpGet("admin/{id}/history")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> GetRecipeHistory(int id)
        {
            return await SafeAction(async () => await _adminRecipeService.GetRecipeHistoryAsync(id));
        }


        [HttpPost("admin/{id}/deleteRecipe")]
        [Authorize(Policy = "AdminOrModerator")]
        public async Task<IActionResult> HardDeleteRecipe(int id)
        {
            return await SafeAction(async () =>
            {
                await _adminRecipeService.HardDeleteRecipe(id);
                return ApiResponse<object>.Success(null, "Recipe hard deleted successfully");
            });
        }
    }


}