namespace CookingCommunity.DTO.Response
{
    public class UserActivityResponseDto
    {
        public int Id { get; set; }
        public string ActivityType { get; set; } = string.Empty;
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public int? RecipeId { get; set; }
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class PagedUserActivitiesResponseDto
    {
        public IEnumerable<UserActivityResponseDto> Activities { get; set; } = new List<UserActivityResponseDto>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}
