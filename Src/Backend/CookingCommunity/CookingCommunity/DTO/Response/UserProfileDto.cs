namespace CookingCommunity.DTO.Response
{
    public class UserProfileDto : UserDto
    {
        public int RecipesCount { get; set; }
        public int FollowersCount { get; set; }
        public int FollowingCount { get; set; }
        public bool IsFollowing { get; set; } // Nếu xem profile người khác
    }
}

