using System.ComponentModel.DataAnnotations;

namespace CookingCommunity.DTO.Request
{
    public class CreateCountryRequest
    {
        [Required(ErrorMessage = "Tên quốc gia là bắt buộc")]
        [MaxLength(100, ErrorMessage = "Tên quốc gia không được vượt quá 100 ký tự")]
        public string Name { get; set; } = string.Empty;

        [MaxLength(10, ErrorMessage = "Mã quốc gia không được vượt quá 10 ký tự")]
        public string? Code { get; set; }
    }
}
