using System.ComponentModel.DataAnnotations;

namespace CookingCommunity.DTO.Request
{
    public class CreateUserByAdminRequest
    {
        [Required]
        [StringLength(50)]
        public string Username { get; set; } = null!;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = null!;

        [Required]
        [MinLength(6)]
        public string Password { get; set; } = null!;



        [Required]
        [DataType(DataType.Password)]
        [Compare("Password", ErrorMessage = "Mật khẩu xác nhận không khớp")]
        public string ConfirmPassword { get; set; } = null!;

        public string? FullName { get; set; }

        [RegularExpression("^(MALE|FEMALE|OTHER)$", ErrorMessage = "Gender must be MALE, FEMALE or OTHER")]
        public string? Gender { get; set; }

        public DateOnly? DateOfBirth { get; set; }

        public string? Bio { get; set; }

        public int RoleId { get; set; } = 1; // mặc định USER

        [RegularExpression("^(NEW|VERIFIED|TRUSTED)$")]
        public string Level { get; set; } = "NEW";

        public int TrustScore { get; set; } = 0;

        [RegularExpression("^(ACTIVE|INACTIVE|BANNED)$")]
        public string Status { get; set; } = "ACTIVE";
    }
}