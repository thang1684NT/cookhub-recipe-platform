// Services/AdminCategoryService.cs
using CookingCommunity.Models;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;
using CookingCommunity.Data;

namespace CookingCommunity.Services;

public class CategoryService : ICategoryService
{
    private readonly CookingCommunityContext _context;

    public CategoryService(CookingCommunityContext context)
    {
        _context = context;
    }

    public async Task<ApiResponse<PagedResponse<CategoryResponse>>> GetCategoriesAsync(FilterCategoryRequest filter)
    {
        var query = _context.Categories.AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();
            query = query.Where(c => c.Name.ToLower().Contains(search));
        }

        var total = await query.CountAsync();

        var categories = await query
            .OrderBy(c => c.Name)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Select(c => new CategoryResponse
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                RecipeCount = c.Recipes.Count
            })
            .ToListAsync();

        var result = new PagedResponse<CategoryResponse>
        {
            Data = categories,
            Total = total,
            Page = filter.Page,
            PageSize = filter.PageSize
        };

        return ApiResponse<PagedResponse<CategoryResponse>>.Success(result);
    }

    public async Task<ApiResponse<CategoryResponse>> CreateCategoryAsync(CreateCategoryRequest request)
    {
        if (await _context.Categories.AnyAsync(c => c.Name == request.Name))
            return ApiResponse<CategoryResponse>.Fail("Tên danh mục đã tồn tại.", 400);

        var category = new Category
        {
            Name = request.Name.Trim(),
            Description = request.Description?.Trim()
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        var response = new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            RecipeCount = 0
        };

        return ApiResponse<CategoryResponse>.Success(response, "Tạo danh mục thành công.");
    }

    public async Task<ApiResponse<CategoryResponse>> UpdateCategoryAsync(int id, UpdateCategoryRequest request)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null)
            return ApiResponse<CategoryResponse>.Fail("Không tìm thấy danh mục.", 404);

        if (await _context.Categories.AnyAsync(c => c.Name == request.Name && c.Id != id))
            return ApiResponse<CategoryResponse>.Fail("Tên danh mục đã tồn tại.", 400);

        category.Name = request.Name.Trim();
        category.Description = request.Description?.Trim();

        await _context.SaveChangesAsync();

        var response = new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            RecipeCount = category.Recipes.Count
        };

        return ApiResponse<CategoryResponse>.Success(response, "Cập nhật thành công.");
    }

    public async Task<ApiResponse<object>> DeleteCategoryAsync(int id)
    {
        var category = await _context.Categories
            .Include(c => c.Recipes)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (category == null)
            return ApiResponse<object>.Fail("Không tìm thấy danh mục.", 400);

        if (category.Recipes.Any())
            return ApiResponse<object>.Fail("Không thể xóa danh mục đang có công thức.", 400);

        _context.Categories.Remove(category);
        await _context.SaveChangesAsync();

        return ApiResponse<object>.Success(null, "Xóa danh mục thành công.");
    }
}