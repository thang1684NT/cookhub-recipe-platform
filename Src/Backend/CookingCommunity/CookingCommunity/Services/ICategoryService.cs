// Services/IAdminCategoryService.cs
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using System.Threading.Tasks;
namespace CookingCommunity.Services;

public interface ICategoryService
{
    Task<ApiResponse<PagedResponse<CategoryResponse>>> GetCategoriesAsync(FilterCategoryRequest filter);
    Task<ApiResponse<CategoryResponse>> CreateCategoryAsync(CreateCategoryRequest request);
    Task<ApiResponse<CategoryResponse>> UpdateCategoryAsync(int id, UpdateCategoryRequest request);
    Task<ApiResponse<object>> DeleteCategoryAsync(int id);
}