using Microsoft.AspNetCore.Mvc;
using CookingCommunity.Services;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.DTO.Request;

namespace CookingCommunity.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GroqController : ApiBaseController<GroqController>
    {
        private readonly IGroqService _groqService;
        private readonly IRecipeRepository _recipeRepository;

        public GroqController(
            IGroqService groqService,
            IRecipeRepository recipeRepository,
            ILogger<GroqController> logger) : base(logger)
        {
            _groqService = groqService;
            _recipeRepository = recipeRepository;
        }

        [HttpGet("test-connection")]
        public async Task<IActionResult> TestConnection()
        {
            return await SafeAction(async () =>
            {
                var isConnected = await _groqService.TestConnectionAsync();

                if (isConnected)
                {
                    return ApiResponse<object>.Success(
                        new { connected = true },
                        "Kết nối với Groq API thành công!"
                    );
                }
                else
                {
                    return ApiResponse<object>.Fail(
                        "Không thể kết nối với Groq API",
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
                var url = "https://api.groq.com/openai/v1/models";
                var httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_groqService.GetApiKey()}");
                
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

        [HttpPost("analyze-recipe-standard")]
        public async Task<IActionResult> AnalyzeRecipeWithStandardResponse([FromBody] AnalyzeRecipeRequest request)
        {
            return await SafeAction(async () =>
            {
                if (request.RecipeId <= 0)
                {
                    throw new ArgumentException("RecipeId không hợp lệ");
                }

                // Lấy công thức từ database với đầy đủ thông tin
                var recipe = await _recipeRepository.GetRecipeByIdAsync(request.RecipeId);
                if (recipe == null)
                {
                    throw new KeyNotFoundException("Không tìm thấy công thức");
                }

                // Lấy danh sách nguyên liệu
                var ingredients = recipe.RecipeIngredients?
                    .Select(i => $"{i.Quantity} {i.Unit} {i.IngredientName}")
                    .ToList() ?? new List<string>();

                // Lấy hướng dẫn nấu ăn
                var instructions = recipe.RecipeSteps?
                    .OrderBy(s => s.StepNumber)
                    .Select(s => s.Description)
                    .ToList() ?? new List<string>();

                // Gọi Groq để phân tích
                var analysis = await _groqService.AnalyzeRecipeWithStandardResponseAsync(
                    recipe.Title,
                    string.Join("\n", ingredients),
                    string.Join("\n", instructions)
                );

                return ApiResponse<object>.Success(
                    analysis,
                    "Phân tích dinh dưỡng thành công"
                );
            });
        }

        [HttpPost("generate")]
        public async Task<IActionResult> GenerateText([FromBody] GenerateTextRequest request)
        {
            return await SafeAction(async () =>
            {
                if (string.IsNullOrWhiteSpace(request.Prompt))
                {
                    throw new ArgumentException("Prompt không được để trống");
                }

                var response = await _groqService.GenerateTextAsync(request.Prompt);

                return ApiResponse<object>.Success(
                    new { prompt = request.Prompt, response = response },
                    "Text generated successfully"
                );
            });
        }

    }
}
