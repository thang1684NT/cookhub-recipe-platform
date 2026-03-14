namespace CookingCommunity.DTO.Response
{
    public class ReportDetailResponse
    {
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public string TargetName { get; set; } = string.Empty;
        public string TargetDescription { get; set; } = string.Empty; // Mô tả recipe/user


        public List<ReportItemResponse> Reports { get; set; } = new();
        public RecipeResponseDto? RecipeDetail { get; set; }

        public int RecipeId { get; set; }
        public string RecipeTitle { get; set; } = string.Empty;

    }
}
