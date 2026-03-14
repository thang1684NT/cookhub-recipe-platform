using Microsoft.AspNetCore.Mvc;
using Supabase;
using CookingCommunity.Models;

namespace CookingCommunity.Controllers
{
    [ApiController]
    [Route("api/test")]
    public class TestController : ControllerBase
    {
        private readonly Supabase.Client _client;

        public TestController(Supabase.Client client)
        {
            _client = client;
        }

        [HttpGet("ping")]
        public IActionResult Ping() => Ok("API Running!");

        [HttpGet("ingredient")]
        public async Task<IActionResult> TestIngredient()
        {
            var result = await _client
                .From<IngredientEmbedding>()
                .Limit(1)
                .Get();

            return Ok(new
            {
                table = "ingredient_embeddings",
                count = result.Models.Count
            });
        }

        [HttpGet("recipe")]
        public async Task<IActionResult> TestRecipe()
        {
            var result = await _client
                .From<RecipeEmbedding>()
                .Limit(1)
                .Get();

            return Ok(new
            {
                table = "recipe_embeddings",
                count = result.Models.Count
            });
        }
    }
}
