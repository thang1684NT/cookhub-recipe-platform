namespace CookingCommunity.DTO.Response
{
    public class StepResponse
    {
        public int StepNumber { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int? EstimatedTime { get; set; }

        public string? ImageUrl { get; set; }
    }
}
