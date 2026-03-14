namespace CookingCommunity.DTO.Response;

public class CategoryResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public int RecipeCount { get; set; } // Số công thức trong danh mục
}