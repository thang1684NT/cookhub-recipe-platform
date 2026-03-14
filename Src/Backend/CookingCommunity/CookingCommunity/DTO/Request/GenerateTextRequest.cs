namespace CookingCommunity.DTO.Request
{
    public class GenerateTextRequest
    {
        public string Prompt { get; set; } = string.Empty;
    }

    public class AnalyzeRecipeRequest
    {
        public int RecipeId { get; set; }
    }
}
