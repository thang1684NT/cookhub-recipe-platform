using System.ComponentModel.DataAnnotations;

namespace CookingCommunity.DTO.Request
{
    public class CreateReportRequest
    {
        [Required]
        public string EntityType { get; set; }

        [Required]
        public int EntityId { get; set; }

        [Required]
        [StringLength(500, MinimumLength = 10)]
        public string Reason { get; set; }
    }
}
