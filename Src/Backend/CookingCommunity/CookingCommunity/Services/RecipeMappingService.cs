using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class RecipeMappingService : IRecipeMappingService
    {
        private readonly CookingCommunityContext _context;

        public RecipeMappingService(CookingCommunityContext context)
        {
            _context = context;
        }

        public async Task<RecipeResponseDto> MapToResponseDtoAsync(Recipe recipe)
        {
            // Reload with all necessary includes if not already loaded
            if (recipe.Author == null || recipe.RecipeIngredients == null || recipe.RecipeSteps == null)
            {
                recipe = await _context.Recipes
                    .Include(r => r.Author)
                    .Include(r => r.Country)
                    .Include(r => r.Categories)
                    .Include(r => r.Tags)
                    .Include(r => r.RecipeIngredients.OrderBy(ri => ri.DisplayOrder))
                    .Include(r => r.RecipeSteps.OrderBy(rs => rs.StepNumber))
                        .ThenInclude(s => s.RecipeStepImages.OrderBy(si => si.DisplayOrder))
                    .Include(r => r.RecipeImages.OrderBy(ri => ri.DisplayOrder))
                    .Include(r => r.RecipeVideos)
                    .FirstOrDefaultAsync(r => r.Id == recipe.Id);
            }

            return new RecipeResponseDto
            {
                Id = recipe.Id,
                Title = recipe.Title,
                Description = recipe.Description,
                ThumbnailUrl = recipe.ThumbnailUrl,
                AuthorId = recipe.AuthorId,
                AuthorName = recipe.Author?.FullName ?? recipe.Author?.Username,
                CountryId = recipe.CountryId,
                CountryName = recipe.Country?.Name,
                CookingTime = recipe.CookingTime,
                ServingSize = recipe.ServingSize,
                Difficulty = recipe.Difficulty,
                Status = recipe.Status ?? "DRAFT",
                CreatedAt = recipe.CreatedAt,
                UpdatedAt = recipe.UpdatedAt,
                ApprovedAt = recipe.ApprovedAt,
                Categories = recipe.Categories?.Select(c => new CategoryDto
                {
                    Id = c.Id,
                    Name = c.Name
                }).ToList() ?? new List<CategoryDto>(),
                Tags = recipe.Tags?.Select(t => new TagDto
                {
                    Id = t.Id,
                    Name = t.Name
                }).ToList() ?? new List<TagDto>(),
                Ingredients = recipe.RecipeIngredients?.Select(ri => new IngredientResponseDto
                {
                    Id = ri.Id,
                    Name = ri.IngredientName,
                    Quantity = ri.Quantity,
                    Unit = ri.Unit,
                    DisplayOrder = ri.DisplayOrder
                }).ToList() ?? new List<IngredientResponseDto>(),
                Steps = recipe.RecipeSteps?.Select(rs => new StepResponseDto
                {
                    Id = rs.Id,
                    StepNumber = rs.StepNumber,
                    Title = rs.Title,
                    Description = rs.Description,
                    EstimatedTime = rs.EstimatedTime,
                    Images = rs.RecipeStepImages?.Select(si => new StepImageResponseDto
                    {
                        Id = si.Id,
                        ImageUrl = si.ImageUrl,
                        Caption = si.Caption,
                        DisplayOrder = si.DisplayOrder
                    }).ToList() ?? new List<StepImageResponseDto>()
                }).ToList() ?? new List<StepResponseDto>(),
                Images = recipe.RecipeImages?.Select(ri => new ImageResponseDto
                {
                    Id = ri.Id,
                    ImageUrl = ri.ImageUrl,
                    IsCover = ri.IsCover ?? false,
                    DisplayOrder = ri.DisplayOrder
                }).ToList() ?? new List<ImageResponseDto>(),
                Videos = recipe.RecipeVideos?.Select(rv => new VideoResponseDto
                {
                    Id = rv.Id,
                    VideoUrl = rv.VideoUrl,
                    Description = rv.Description
                }).ToList() ?? new List<VideoResponseDto>()
            };
        }

        public async Task<RecipeResponseDto> MapToResponseDtoAsync(int recipeId)
        {
            var recipe = await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Include(r => r.RecipeIngredients.OrderBy(ri => ri.DisplayOrder))
                .Include(r => r.RecipeSteps.OrderBy(rs => rs.StepNumber))
                    .ThenInclude(s => s.RecipeStepImages.OrderBy(si => si.DisplayOrder))
                .Include(r => r.RecipeImages.OrderBy(ri => ri.DisplayOrder))
                .Include(r => r.RecipeVideos)
                .FirstOrDefaultAsync(r => r.Id == recipeId);

            return await MapToResponseDtoAsync(recipe);
        }

        public RecipeSummaryDto MapToSummaryDto(Recipe recipe)
        {
            var coverImageUrl = recipe.RecipeImages?
                .OrderBy(ri => ri.DisplayOrder)
                .FirstOrDefault(ri => ri.IsCover == true)?.ImageUrl
                ?? recipe.RecipeImages?
                    .OrderBy(ri => ri.DisplayOrder)
                    .FirstOrDefault()?.ImageUrl;

            // Get the latest rejection reason if recipe is rejected
            var rejectionReason = recipe.Status == "REJECTED" 
                ? recipe.Approvals?
                    .Where(a => a.Action == "REJECTED" && !string.IsNullOrEmpty(a.Reason))
                    .OrderByDescending(a => a.CreatedAt)
                    .FirstOrDefault()?.Reason
                : null;

            return new RecipeSummaryDto
            {
                Id = recipe.Id,
                Title = recipe.Title,
                Description = recipe.Description,
                ThumbnailUrl = recipe.ThumbnailUrl ?? coverImageUrl,
                AuthorId = recipe.AuthorId,
                AuthorName = recipe.Author?.FullName ?? recipe.Author?.Username,
                CountryName = recipe.Country?.Name,
                CookingTime = recipe.CookingTime,
                ServingSize = recipe.ServingSize,
                Difficulty = recipe.Difficulty,
                Status = recipe.Status ?? "DRAFT",
                CreatedAt = recipe.CreatedAt,
                UpdatedAt = recipe.UpdatedAt,
                RejectionReason = rejectionReason,
                FavoriteCount = recipe.Favorites?.Count ?? 0,
                RatingCount = recipe.Ratings?.Count ?? 0,
                AverageRating = recipe.Ratings?.Any() == true ? recipe.Ratings.Average(rt => rt.Score) : null,
                CommentsCount = recipe.Comments?.Count ?? 0
                ,
                Categories = recipe.Categories?.Select(c => new CategoryDto { Id = c.Id, Name = c.Name }).ToList() ?? new List<CategoryDto>()
                     ,
                     CategoryId = recipe.Categories?.FirstOrDefault()?.Id
            };
        }

        public List<RecipeSummaryDto> MapToSummaryDtoList(IEnumerable<Recipe> recipes)
        {
            return recipes.Select(MapToSummaryDto).ToList();
        }
    }
}
