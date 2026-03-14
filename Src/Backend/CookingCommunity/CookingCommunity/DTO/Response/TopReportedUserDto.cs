namespace CookingCommunity.DTO.Response
{
    public class TopReportedUserDto
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public int ReportCount { get; set; }
        public string Status { get; set; } = "ACTIVE";
    }
}
