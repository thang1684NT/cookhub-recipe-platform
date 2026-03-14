namespace CookingCommunity.DTO.Request
{
    public class UpdateProfileRequestDto
    {
        public string? FullName { get; set; }
        public string? Username { get; set; }
        public string? Gender { get; set; }
        public DateOnly? DateOfBirth { get; set; }
        public string? Bio { get; set; }
        public string? AvatarUrl { get; set; }
    }
}

