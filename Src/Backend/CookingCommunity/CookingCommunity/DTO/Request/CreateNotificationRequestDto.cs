using System.ComponentModel.DataAnnotations;

namespace CookingCommunity.DTO.Request
{
    public class CreateNotificationRequestDto
    {
        [Required]
        public int UserId { get; set; }

        [Required]
        [StringLength(255)]
        public string Message { get; set; } = null!;

        [StringLength(30)]
        public string? Type { get; set; }
    }

    public class MarkAsReadRequestDto
    {
        [Required]
        public int NotificationId { get; set; }
    }

    public class BulkMarkAsReadRequestDto
    {
        [Required]
        public List<int> NotificationIds { get; set; } = new();
    }
}
