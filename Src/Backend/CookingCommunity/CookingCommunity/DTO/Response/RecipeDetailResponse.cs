namespace CookingCommunity.DTO.Response
{
    public class RecipeDetailResponse : RecipeResponseDto
    {
        public string AuthorUsername { get; set; } = string.Empty;

        public string Difficulty { get; set; } = string.Empty;
        public int CookingTime { get; set; }
        public int ServingSize { get; set; }
        public string Status { get; set; } = string.Empty;
        public List<IngredientResponseDto> Ingredients { get; set; } = new();
        public List<StepResponseDto> Steps { get; set; } = new();



        public int LikeCount { get; set; }
        public int CommentCount { get; set; }
        public int ReportCount { get; set; }
    }
}
