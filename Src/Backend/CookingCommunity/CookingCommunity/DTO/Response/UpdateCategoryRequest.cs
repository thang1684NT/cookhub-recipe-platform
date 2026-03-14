using System.ComponentModel.DataAnnotations;

namespace CookingCommunity.DTO.Response
{
    public class UpdateCategoryRequest
    {
        [MaxLength(100)]
        public string? Name { get; set; }

        [MaxLength(500)]
        public string? Description { get; set; }
    }
}
