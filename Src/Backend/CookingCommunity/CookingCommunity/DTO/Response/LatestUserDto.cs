namespace CookingCommunity.DTO.Response
{
    public class LatestUserDto
    {
        public int Id { get; set; }
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string Status { get; set; } = "ACTIVE";
    }
}
