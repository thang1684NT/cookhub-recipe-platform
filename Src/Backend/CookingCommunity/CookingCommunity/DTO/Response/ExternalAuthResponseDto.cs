namespace CookingCommunity.DTO.Response
{
    public class ExternalAuthResponseDto : AuthResponseDto
    {
        public string Provider { get; set; } = string.Empty; // GOOGLE/GITHUB
    }
}
