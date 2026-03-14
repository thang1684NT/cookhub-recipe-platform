namespace CookingCommunity.DTO.Response
{
    public class UserActivityLogDto
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string ActivityType { get; set; } = null!;
        public int PointsChanged { get; set; }
        public string? Description { get; set; }
        public DateTime? CreatedAt { get; set; }
    }
}
