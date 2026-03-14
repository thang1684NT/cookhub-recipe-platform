using System.Text.Json;
using System.Text.Json.Serialization;

namespace CookingCommunity.DTO.Response
{
      public class NutritionAnalysisResponse
    {
        [JsonPropertyName("ingredientBreakdown")]
        public List<IngredientNutrition> IngredientBreakdown { get; set; } = new();

        // Các trường dinh dưỡng chính
        public double Calories { get; set; }
        public double Protein { get; set; }
        public double Carbs { get; set; }
        public double Fat { get; set; }
        public double Fiber { get; set; }
        public double Sugar { get; set; }
        public double Sodium { get; set; }
        
        // Các trường thông tin bổ sung
        public string ServingSize { get; set; } = string.Empty;
        
        // Các trường health advice
        public string Benefits { get; set; } = string.Empty;
        public string Warnings { get; set; } = string.Empty;
        public string SuitableFor { get; set; } = string.Empty;
        public string Recommendations { get; set; } = string.Empty;
        public List<string> Allergens { get; set; } = new();
        public List<string> DietTypes { get; set; } = new();

        // Các thuộc tính phụ trợ
        [JsonIgnore]
        public bool Success { get; set; }
        
    [JsonIgnore]
        public string Message { get; set; } = string.Empty;
    }

    public class IngredientNutrition
    {
        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;

        [JsonPropertyName("quantity")]
        [JsonConverter(typeof(ContentToStringConverter))]
        public string Quantity { get; set; } = string.Empty;

        [JsonPropertyName("unit")]
        [JsonConverter(typeof(ContentToStringConverter))]
        public string Unit { get; set; } = string.Empty;

        [JsonPropertyName("calories")]
        public double Calories { get; set; }

        [JsonPropertyName("protein")]
        public double Protein { get; set; }

        [JsonPropertyName("carbs")]
        public double Carbs { get; set; }

        [JsonPropertyName("fat")]
        public double Fat { get; set; }

        [JsonPropertyName("fiber")]
        public double Fiber { get; set; }

        [JsonPropertyName("sugar")]
        public double Sugar { get; set; }

        [JsonPropertyName("sodium")]
        public double Sodium { get; set; }

        [JsonPropertyName("notes")]
        public string Notes { get; set; } = string.Empty;
    }

    public class HealthAdvice
    {
        [JsonPropertyName("benefits")]
        public string Benefits { get; set; } = string.Empty;

        [JsonPropertyName("warnings")]
        public string Warnings { get; set; } = string.Empty;

        [JsonPropertyName("suitableFor")]
        public string SuitableFor { get; set; } = string.Empty;

        [JsonPropertyName("recommendations")]
        public string Recommendations { get; set; } = string.Empty;

        [JsonPropertyName("allergens")]
        public List<string> Allergens { get; set; } = new();

        [JsonPropertyName("dietTypes")]
        public List<string> DietTypes { get; set; } = new();
    }

    public class ContentToStringConverter : JsonConverter<string>
    {
        public override string Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            if (reader.TokenType == JsonTokenType.Number)
            {
                return reader.GetDouble().ToString();
            }
            if (reader.TokenType == JsonTokenType.String)
            {
                return reader.GetString() ?? string.Empty;
            }
            return string.Empty;
        }

        public override void Write(Utf8JsonWriter writer, string value, JsonSerializerOptions options)
        {
            writer.WriteStringValue(value);
        }
    }
}
