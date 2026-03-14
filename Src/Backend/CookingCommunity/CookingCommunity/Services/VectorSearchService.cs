using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Supabase;
using System.Text.Json;
using CookingCommunity.Exceptions;
using CookingCommunity.DTO.Response;
using CookingCommunity.Data;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Services
{
    public class VectorSearchService : IVectorSearchService
    {
        private readonly Client _supabaseClient;
        private readonly IGeminiService _geminiService;
        private readonly IRecipeRepository _recipeRepository;
        private readonly IGroqService _groqService;
        private readonly IRecipeMappingService _mappingService;
        private readonly CookingCommunityContext _context;

        public VectorSearchService(
            Client supabaseClient, 
            IGeminiService geminiService, 
            IRecipeRepository recipeRepository,
            IGroqService groqService,
            IRecipeMappingService mappingService,
            CookingCommunityContext context)
        {
            _supabaseClient = supabaseClient;
            _geminiService = geminiService;
            _recipeRepository = recipeRepository;
            _groqService = groqService;
            _mappingService = mappingService;
            _context = context;
        }

        public async Task<bool> SyncAllRecipesAsync()
        {
            try 
            {
                int page = 1;
                int pageSize = 20; 
                bool hasMore = true;

                while (hasMore)
                {
                    var recipes = await _recipeRepository.GetRecipesAsync(page: page, pageSize: pageSize, status: "APPROVED"); 
                    
                    if (recipes == null || !recipes.Any())
                    {
                        hasMore = false;
                        break;
                    }

                    foreach (var recipe in recipes)
                    {
                        var detail = await _recipeRepository.GetRecipeByIdAsync(recipe.Id);
                        if (detail == null) continue;
                        
                        var ingredients = string.Join(", ", detail.RecipeIngredients.Select(ri => $"{ri.Quantity} {ri.Unit} {ri.IngredientName}"));
                        var instructions = string.Join(". ", detail.RecipeSteps.OrderBy(s => s.StepNumber).Select(s => s.Description));
                        var tags = detail.Tags?.Select(t => t.Name).ToList();
                        var tagString = tags != null ? string.Join(", ", tags) : "";
                        var category = detail.Categories?.FirstOrDefault()?.Name ?? "";
                        var country = detail.Country?.Name ?? "";
                        var cookingTime = detail.CookingTime.HasValue ? $"{detail.CookingTime} phút" : "";
                        var difficulty = detail.Difficulty ?? "";

                        // tổng hợp để tạo văn bản emd
                        var textToEmbed = $"Món: {detail.Title}. " +
                                          $"Mô tả: {detail.Description}. " +
                                          $"Thể loại: {category}. " +
                                          $"Quốc gia: {country}. " +
                                          $"Độ khó: {difficulty}. " +
                                          $"Thời gian: {cookingTime}. " +
                                          $"Tags: {tagString}. " +
                                          $"Nguyên liệu: {ingredients}. " +
                                          $"Cách làm: {instructions}";
                        
                        var embedding = await _geminiService.GetEmbeddingAsync(textToEmbed);
                        
                        var recipeEmbedding = new RecipeEmbedding
                        {
                            RecipeId = detail.Id,
                            Title = detail.Title,
                            Ingredients = ingredients,
                            Instructions = instructions,
                            Embedding = embedding
                        };
                        
                        await _supabaseClient.From<RecipeEmbedding>().Upsert(recipeEmbedding, new Supabase.Postgrest.QueryOptions { Returning = Supabase.Postgrest.QueryOptions.ReturnType.Minimal });
                    }
                    
                    page++;
                }
                return true;
            }
            catch (Exception ex)
            {
                 throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Sync Error: {ex.Message}");
            }
        }

        public async Task<bool> SyncRecipeAsync(int recipeId)
        {
            try
            {
                var detail = await _recipeRepository.GetRecipeByIdAsync(recipeId);
                if (detail == null) return false;

                var ingredients = string.Join(", ", detail.RecipeIngredients.Select(ri => $"{ri.Quantity} {ri.Unit} {ri.IngredientName}"));
                var instructions = string.Join(". ", detail.RecipeSteps.OrderBy(s => s.StepNumber).Select(s => s.Description));
                var tags = detail.Tags?.Select(t => t.Name).ToList();
                var tagString = tags != null ? string.Join(", ", tags) : "";
                var category = detail.Categories?.FirstOrDefault()?.Name ?? "";
                var country = detail.Country?.Name ?? "";
                var cookingTime = detail.CookingTime.HasValue ? $"{detail.CookingTime} phút" : "";
                var difficulty = detail.Difficulty ?? "";

                // tổng hợp để tạo văn bản emd
                var textToEmbed = $"Món: {detail.Title}. " +
                                  $"Mô tả: {detail.Description}. " +
                                  $"Thể loại: {category}. " +
                                  $"Quốc gia: {country}. " +
                                  $"Độ khó: {difficulty}. " +
                                  $"Thời gian: {cookingTime}. " +
                                  $"Tags: {tagString}. " +
                                  $"Nguyên liệu: {ingredients}. " +
                                  $"Cách làm: {instructions}";

                var embedding = await _geminiService.GetEmbeddingAsync(textToEmbed);

                var recipeEmbedding = new RecipeEmbedding
                {
                    RecipeId = detail.Id,
                    Title = detail.Title,
                    Ingredients = ingredients,
                    Instructions = instructions,
                    Embedding = embedding
                };

                await _supabaseClient.From<RecipeEmbedding>().Upsert(recipeEmbedding, new Supabase.Postgrest.QueryOptions { Returning = Supabase.Postgrest.QueryOptions.ReturnType.Minimal });
                return true;
            }
            catch (Exception ex)
            {
                throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Sync One Recipe Error: {ex.Message}");
            }
        }

        public async Task<List<int>> SearchSimilarRecipesAsync(string query, int limit = 15)
        {
            try
            {
                var embedding = await _geminiService.GetEmbeddingAsync(query);
                
                var parameters = new Dictionary<string, object>
                {
                    { "query_embedding", embedding },
                    { "match_threshold", 0.5 }, 
                    { "match_count", limit }
                };

                var response = await _supabaseClient.Rpc("match_recipes", parameters);

                if (response == null || string.IsNullOrEmpty(response.Content))
                    return new List<int>();

               var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var matches = JsonSerializer.Deserialize<List<RecipeMatch>>(response.Content, options);

                return matches?.Select(m => m.RecipeId).ToList() ?? new List<int>();
            }
            catch (Exception ex)
            {
               throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Vector Search Error: {ex.Message}");
            }
        }

        public async Task<RecipeListResponseDto> SmartSearchRecipesAsync(string query, int? userId = null)
        {
            if (string.IsNullOrWhiteSpace(query))
                throw new ArgumentException("Query is required");

            var recipeIds = await SearchSimilarRecipesAsync(query, limit: 30);
            
            if (!recipeIds.Any())
                return new RecipeListResponseDto();

            var entities = await _context.Recipes
                .Include(r => r.Author)
                .Include(r => r.Country)
                .Include(r => r.RecipeIngredients)
                .Include(r => r.RecipeImages)
                .Include(r => r.Favorites)
                .Include(r => r.Ratings)
                .Include(r => r.Comments)
                .Include(r => r.Categories)
                .Include(r => r.Tags)
                .Where(r => recipeIds.Contains(r.Id) && r.Status == "APPROVED")
                .ToListAsync();

            if (!entities.Any())
                 return new RecipeListResponseDto();

            var candidates = new List<RecipeResponseDto>();
            foreach (var entity in entities)
            {
                candidates.Add(await _mappingService.MapToResponseDtoAsync(entity));
            }

            var filteredDtos = await _groqService.FilterAndRankRecipesAsync(query, candidates);
            
            var summaryList = new List<RecipeSummaryDto>();
            
            foreach(var dto in filteredDtos)
            {
                var entity = entities.FirstOrDefault(e => e.Id == dto.Id);
                if (entity != null)
                {
                    var summary = _mappingService.MapToSummaryDto(entity);
                    
                    if (userId.HasValue && entity.Favorites != null)
                    {
                        summary.IsFavorited = entity.Favorites.Any(f => f.UserId == userId.Value);
                    }

                    summaryList.Add(summary);
                }
            }

            return new RecipeListResponseDto
            {
                Recipes = summaryList,
                TotalCount = summaryList.Count,
                PageNumber = 1,
                PageSize = summaryList.Count,
                TotalPages = 1
            };
        }

        private class RecipeMatch
        {
            public int RecipeId { get; set; }
            public float Similarity { get; set; }
        }
    }
}
