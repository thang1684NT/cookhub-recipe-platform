namespace CookingCommunity.DTO.Response
{
    public class UserAdminResponse
    {


        public int Id { get; set; }
        public string Username { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? FullName { get; set; }
        public string? AvatarUrl { get; set; }
        public string RoleName { get; set; } = null!;
        public string? Level { get; set; }
        public int TrustScore { get; set; }
        public string Status { get; set; } = null!;
        public DateTime? CreatedAt { get; set; }
        public DateTime? LastLogin { get; set; }
    }
}
