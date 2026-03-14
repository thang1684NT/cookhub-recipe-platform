namespace CookingCommunity.DTO.Response
{
    public class UserDto
    {
        public int Id { get; set; }
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public string? Gender { get; set; }
        public DateOnly? DateOfBirth { get; set; }
        public string? Bio { get; set; }
        public string Level { get; set; } = "NEW";
        public int TrustScore { get; set; } = 0;
        public string Status { get; set; } = "ACTIVE";
        public DateTime CreatedAt { get; set; }



        public string? RoleName { get; set; }
    }
}
