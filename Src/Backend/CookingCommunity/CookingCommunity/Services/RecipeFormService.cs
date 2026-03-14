using System.Text.Json;
using System.Text.RegularExpressions;
using CookingCommunity.DTO.Request;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using System.Linq;

namespace CookingCommunity.Services
{
    public class RecipeFormService : IRecipeFormService
    {
        private readonly ILogger<RecipeFormService> _logger;

        public RecipeFormService(ILogger<RecipeFormService> logger)
        {
            _logger = logger;
        }

        public void PopulateCreateRecipeRequest(HttpRequest httpRequest, CreateRecipeRequestDto request)
        {
            var form = httpRequest.Form;

            if (form.ContainsKey("Steps") && !string.IsNullOrEmpty(form["Steps"].ToString()))
            {
                try
                {
                    var stepsJson = form["Steps"].ToString();
                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };
                    request.Steps = JsonSerializer.Deserialize<List<StepDto>>(stepsJson, options) ?? new List<StepDto>();
                    _logger.LogInformation("Parsed {Count} steps from JSON", request.Steps.Count);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to parse Steps JSON: {StepsJson}", form["Steps"].ToString());
                    request.Steps = new List<StepDto>();
                }
            }
            else
            {
                request.Steps = new List<StepDto>();
            }

            if (form.ContainsKey("Ingredients") && !string.IsNullOrEmpty(form["Ingredients"].ToString()))
            {
                try
                {
                    var ingredientsJson = form["Ingredients"].ToString();
                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };
                    request.Ingredients = JsonSerializer.Deserialize<List<IngredientDto>>(ingredientsJson, options) ?? new List<IngredientDto>();
                    _logger.LogInformation("Parsed {Count} ingredients from JSON", request.Ingredients.Count);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to parse Ingredients JSON: {IngredientsJson}", form["Ingredients"].ToString());
                    request.Ingredients = new List<IngredientDto>();
                }
            }
            else
            {
                request.Ingredients = new List<IngredientDto>();
            }

            if (form.ContainsKey("CategoryIds"))
            {
                var categoryIds = form["CategoryIds"]
                    .Where(v => !string.IsNullOrEmpty(v))
                    .Select(v => int.TryParse(v, out int id) ? id : (int?)null)
                    .Where(id => id.HasValue)
                    .Select(id => id!.Value)
                    .ToList();

                if (categoryIds.Any())
                {
                    request.CategoryIds = categoryIds;
                }
            }

            if (form.ContainsKey("TagNames"))
            {
                var tagNames = form["TagNames"]
                    .Where(v => !string.IsNullOrEmpty(v))
                    .ToList();

                if (tagNames.Any())
                {
                    request.TagNames = tagNames;
                }
            }

            if (request.Steps != null && httpRequest.Form.Files.Count > 0)
            {
                var files = httpRequest.Form.Files;

                var stepImagesFiles = files
                    .Where(f => f.Name.StartsWith("StepImages_"))
                    .GroupBy(f =>
                    {
                        var match = Regex.Match(f.Name, @"StepImages_(\d+)");
                        return match.Success ? int.Parse(match.Groups[1].Value) : -1;
                    })
                    .Where(g => g.Key >= 0 && g.Key < request.Steps.Count)
                    .ToDictionary(g => g.Key, g => g.ToList());

                foreach (var kvp in stepImagesFiles)
                {
                    var stepIndex = kvp.Key;
                    if (stepIndex >= 0 && stepIndex < request.Steps.Count)
                    {
                        request.Steps[stepIndex].StepImages = kvp.Value.Cast<IFormFile>().ToList();
                    }
                }
            }
        }

        public void PopulateUpdateRecipeRequest(HttpRequest httpRequest, UpdateRecipeRequestDto request)
        {
            var form = httpRequest.Form;

            if (form.ContainsKey("Steps") && !string.IsNullOrEmpty(form["Steps"].ToString()))
            {
                try
                {
                    var stepsJson = form["Steps"].ToString();
                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };
                    var parsedSteps = JsonSerializer.Deserialize<List<StepDto>>(stepsJson, options);
                    if (parsedSteps != null)
                    {
                        request.Steps = parsedSteps;
                    }
                }
                catch
                {
                }
            }

            if (form.ContainsKey("Ingredients") && !string.IsNullOrEmpty(form["Ingredients"].ToString()))
            {
                try
                {
                    var ingredientsJson = form["Ingredients"].ToString();
                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };
                    var parsedIngredients = JsonSerializer.Deserialize<List<IngredientDto>>(ingredientsJson, options);
                    if (parsedIngredients != null)
                    {
                        request.Ingredients = parsedIngredients;
                    }
                }
                catch
                {
                }
            }

            if (request.Steps != null && httpRequest.Form.Files.Count > 0)
            {
                var files = httpRequest.Form.Files;

                var stepImagesFiles = files
                    .Where(f => f.Name.StartsWith("StepImages_"))
                    .GroupBy(f =>
                    {
                        var match = Regex.Match(f.Name, @"StepImages_(\d+)");
                        return match.Success ? int.Parse(match.Groups[1].Value) : -1;
                    })
                    .Where(g => g.Key >= 0 && g.Key < request.Steps.Count)
                    .ToDictionary(g => g.Key, g => g.ToList());

                foreach (var kvp in stepImagesFiles)
                {
                    var stepIndex = kvp.Key;
                    if (stepIndex >= 0 && stepIndex < request.Steps.Count)
                    {
                        request.Steps[stepIndex].StepImages = kvp.Value.Cast<IFormFile>().ToList();
                    }
                }
            }

            if (request.NewThumbnail == null)
            {
                var thumbFile = httpRequest.Form.Files.FirstOrDefault(f => f.Name == "Thumbnail");
                if (thumbFile != null)
                {
                    request.NewThumbnail = thumbFile;
                }
            }

            if (request.NewImages == null || !request.NewImages.Any())
            {
                var imageFiles = httpRequest.Form.Files
                    .Where(f => f.Name == "Images")
                    .Cast<IFormFile>()
                    .ToList();
                if (imageFiles.Any())
                {
                    request.NewImages = imageFiles;
                }
            }

            if (request.NewVideos == null || !request.NewVideos.Any())
            {
                var videoFiles = httpRequest.Form.Files
                    .Where(f => f.Name == "Videos")
                    .Cast<IFormFile>()
                    .ToList();
                if (videoFiles.Any())
                {
                    request.NewVideos = videoFiles;
                }
            }
        }
    }
}
