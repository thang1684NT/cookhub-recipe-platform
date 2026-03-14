using Microsoft.AspNetCore.Mvc;
using CookingCommunity.Services;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;

namespace CookingCommunity.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GeminiController : ApiBaseController<GeminiController>
    {
        private readonly IGeminiService _geminiService;

        private readonly IRecipeService _recipeService;
        private readonly IRecipeRepository _recipeRepository;

        public GeminiController(
            IGeminiService geminiService,
            IRecipeService recipeService,
            IRecipeRepository recipeRepository,
            ILogger<GeminiController> logger) : base(logger)
        {
            _geminiService = geminiService;
            _recipeService = recipeService;
            _recipeRepository = recipeRepository;
        }

        [HttpGet("test-connection")]
        public async Task<IActionResult> TestConnection()
        {
            return await SafeAction(async () =>
            {
                var isConnected = await _geminiService.TestConnectionAsync();

                if (isConnected)
                {
                    return ApiResponse<object>.Success(
                        new { connected = true },
                        "Kết nối với Gemini API thành công!"
                    );
                }
                else
                {
                    return ApiResponse<object>.Fail(
                        "Không thể kết nối với Gemini API",
                        500
                    );
                }
            });
        }

        [HttpGet("list-models")]
        public async Task<IActionResult> ListModels()
        {
            return await SafeAction(async () =>
            {
                var url = $"https://generativelanguage.googleapis.com/v1/models?key={_geminiService.GetApiKey()}";
                var httpClient = new HttpClient();
                var response = await httpClient.GetAsync(url);
                var content = await response.Content.ReadAsStringAsync();

                if (response.IsSuccessStatusCode)
                {
                    return ApiResponse<object>.Success(
                        new { models = content },
                        "Models retrieved successfully"
                    );
                }
                else
                {
                    return ApiResponse<object>.Fail(
                        $"Error listing models: {response.StatusCode}",
                        500
                    );
                }
            });
        }








    }






}