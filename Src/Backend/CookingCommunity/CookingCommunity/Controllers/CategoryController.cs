// Controllers/AdminCategoryController.cs
using CookingCommunity.Controllers;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CookingCommunity.Interfaces;
using AutoMapper;
namespace CookingCommunity.Controllers
{
    [Route("api/categories")]
    [ApiController]
    public class CategoryController : ApiBaseController<CategoryController>
    {
        private readonly ICategoryService _service;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IMapper _mapper;

        public CategoryController(ILogger<CategoryController> logger, ICategoryRepository categoryRepository, IMapper mapper, ICategoryService service) : base(logger)
        {
            _categoryRepository = categoryRepository;
            _mapper = mapper;
            _service = service;
        }

        [HttpGet]
        [AllowAnonymous]
        public Task<IActionResult> GetAllCategories()
        {
            return SafeAction(async () =>
        {
            var categories = await _categoryRepository.GetAllCategoriesAsync();
            var categoryDtos = categories.Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                RecipesCount = c.Recipes?.Count(r => r.Status == "APPROVED") ?? 0
            }).ToList();

            return ApiResponse<IEnumerable<CategoryDto>>.Success(categoryDtos, "Categories retrieved successfully");
        });
        }
        
    
        [HttpGet("filter")]
        public async Task<IActionResult> GetCategories([FromQuery] FilterCategoryRequest filter)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.GetCategoriesAsync(filter);
                return result;
            });
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public Task<IActionResult> GetCategoryById(int id)
        {
            return SafeAction(async () =>
    {
        var category = await _categoryRepository.GetCategoryByIdAsync(id);
        if (category == null)
        {
            return ApiResponse<CategoryDto>.Fail("Category not found", 404);
        }

        var count = await _categoryRepository.GetCategoryRecipesCountAsync(id);
        var dto = new CategoryDto
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            RecipesCount = count
        };

        return ApiResponse<CategoryDto>.Success(dto, "Category retrieved successfully");
    });
        }
        [HttpPost]
        public async Task<IActionResult> CreateCategory(CreateCategoryRequest request)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.CreateCategoryAsync(request);
                return result;
            });
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCategory(int id, UpdateCategoryRequest request)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.UpdateCategoryAsync(id, request);
                return result;
            });
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            return await SafeAction(async () =>
            {
                var result = await _service.DeleteCategoryAsync(id);
                return result;
            });
        }

    }
}

