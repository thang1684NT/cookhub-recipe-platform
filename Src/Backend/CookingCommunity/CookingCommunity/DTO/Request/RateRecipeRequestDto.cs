namespace CookingCommunity.DTO.Request
{
    public class RateRecipeRequestDto
    {
        public int RecipeId { get; set; }
        public int Score { get; set; } // 1-5
        public string? Review { get; set; }
    }
}