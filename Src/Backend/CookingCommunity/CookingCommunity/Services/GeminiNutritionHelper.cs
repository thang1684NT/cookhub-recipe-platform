using System.Text.Json;
using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public static class GeminiNutritionHelper
    {
        public static List<IngredientNutrition> ParseIngredientBreakdown(object? value)
        {
            if (value == null) return new List<IngredientNutrition>();
            
            if (value is JsonElement element)
            {
                if (element.ValueKind == JsonValueKind.Array)
                {
                    return element.EnumerateArray().Select(ParseSingleIngredient).ToList();
                }
            }
            
            return new List<IngredientNutrition>();
        }

        private static IngredientNutrition ParseSingleIngredient(JsonElement element)
        {
            var ingredient = new IngredientNutrition();
            
            if (element.TryGetProperty("name", out var nameProp))
                ingredient.Name = nameProp.GetString() ?? "";
            
            if (element.TryGetProperty("quantity", out var quantityProp))
            {
                if (quantityProp.ValueKind == JsonValueKind.String)
                {
                    ingredient.Quantity = quantityProp.GetString() ?? "";
                }
                else if (quantityProp.ValueKind == JsonValueKind.Number)
                {
                    ingredient.Quantity = quantityProp.GetDouble().ToString();
                }
                else
                {
                    ingredient.Quantity = quantityProp.ToString() ?? "";
                }
            }
            
            if (element.TryGetProperty("unit", out var unitProp))
                ingredient.Unit = unitProp.GetString() ?? "";
            
            if (element.TryGetProperty("calories", out var caloriesProp))
                ingredient.Calories = ParseDoubleFromElement(caloriesProp);
            
            if (element.TryGetProperty("protein", out var proteinProp))
                ingredient.Protein = ParseDoubleFromElement(proteinProp);
            
            if (element.TryGetProperty("carbs", out var carbsProp))
                ingredient.Carbs = ParseDoubleFromElement(carbsProp);
            
            if (element.TryGetProperty("fat", out var fatProp))
                ingredient.Fat = ParseDoubleFromElement(fatProp);
            
            if (element.TryGetProperty("fiber", out var fiberProp))
                ingredient.Fiber = ParseDoubleFromElement(fiberProp);
            
            if (element.TryGetProperty("sugar", out var sugarProp))
                ingredient.Sugar = ParseDoubleFromElement(sugarProp);
            
            if (element.TryGetProperty("sodium", out var sodiumProp))
                ingredient.Sodium = ParseDoubleFromElement(sodiumProp);
            
            if (element.TryGetProperty("notes", out var notesProp))
                ingredient.Notes = notesProp.GetString() ?? "";
            
            return ingredient;
        }

        private static double ParseDoubleFromElement(JsonElement element)
        {
            if (element.ValueKind == JsonValueKind.Number)
                return element.GetDouble();
            else if (element.ValueKind == JsonValueKind.String)
            {
                var str = element.GetString();
                if (double.TryParse(str, out var result))
                    return result;
            }
            return 0;
        }
    }
}
