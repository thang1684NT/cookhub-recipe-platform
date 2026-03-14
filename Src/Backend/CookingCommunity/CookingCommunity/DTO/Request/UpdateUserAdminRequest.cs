namespace CookingCommunity.DTO.Request
{
    public class UpdateUserAdminRequest
    {

        public string? FullName { get; set; }
        public string? RoleName { get; set; } // "USER", "MODERATOR", "ADMIN"
        public string? Status { get; set; }   // "ACTIVE", "INACTIVE", "BANNED"
        public int? TrustScore { get; set; }
    }
}
