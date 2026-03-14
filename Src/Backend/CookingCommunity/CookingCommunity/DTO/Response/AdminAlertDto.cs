namespace CookingCommunity.DTO.Response
{

    public class AdminAlertDto
    {
        public string Type { get; set; } = "warning"; // danger, warning, success
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public int Count { get; set; } // Tổng số notification
        public int UnreadCount { get; set; } // Số chưa đọc
        public bool IsAllRead { get; set; } // Đã đọc hết chưa
    }
}
