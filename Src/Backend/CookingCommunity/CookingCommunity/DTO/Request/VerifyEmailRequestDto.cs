namespace CookingCommunity.DTO.Request
{
    public class VerifyEmailRequestDto
    {
        public string Email { get; set; } = string.Empty;
        public string OtpCode { get; set; } = string.Empty;
    }
}
