using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SearchController : ApiBaseController<SearchController>
    {
        private readonly IVectorSearchService _vectorSearchService;
        private readonly IRecipeService _recipeService;
        private readonly IGroqService _groqService;
        private readonly IRecipeMappingService _mappingService;
        private readonly CookingCommunityContext _context;

        public SearchController(
            ILogger<SearchController> logger,
            IVectorSearchService vectorSearchService, 
            IRecipeService recipeService, 
            IGroqService groqService,
            IRecipeMappingService mappingService,
            CookingCommunityContext context) : base(logger)
        {
            _vectorSearchService = vectorSearchService;
            _recipeService = recipeService;
            _groqService = groqService;
            _mappingService = mappingService;
            _context = context;
        }

        [HttpPost("sync")]
        public Task<IActionResult> SyncEmbeddings()
        {
            return SafeAction(async () =>
            {
                var result = await _vectorSearchService.SyncAllRecipesAsync();
                if (result)
                    return ApiResponse<object>.Success(null, "Synchronization completed successfully.");
                
                throw new Exception("Synchronization failed.");
            });
        }

        [HttpGet("smart-search")]
        public Task<IActionResult> SearchRecipes([FromQuery] string query)
        {
            return SafeAction(async () =>
            {
                // 0. Get User ID if authenticated
                int? userId = null;
                if (User.Identity?.IsAuthenticated == true)
                {
                    var userIdValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    if (int.TryParse(userIdValue, out var parsedUserId))
                    {
                        userId = parsedUserId;
                    }
                }

                var result = await _vectorSearchService.SmartSearchRecipesAsync(query, userId);
                return ApiResponse<RecipeListResponseDto>.Success(result, "Smart search completed successfully");
            });
        }
    }
}
