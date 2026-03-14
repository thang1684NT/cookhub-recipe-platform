namespace CookingCommunity.DTO.Request
{
    public class CreateUserActivityRequestDto
    {
        public int UserId { get; set; }
        public string ActivityType { get; set; } = string.Empty;
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public string? Description { get; set; }
    }
}
