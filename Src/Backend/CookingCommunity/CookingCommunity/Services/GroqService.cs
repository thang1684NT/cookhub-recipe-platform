using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using CookingCommunity.DTO.Response;
using System.Collections.Generic;
using CookingCommunity.Exceptions;

namespace CookingCommunity.Services
{
    public class GroqService : IGroqService
    {
        private readonly HttpClient _httpClient;
        private readonly string _apiKey;

        private readonly string _baseUrl = "https://api.groq.com/openai/v1/chat/completions";
        private readonly string _model = "openai/gpt-oss-120b"; // Updated to top-tier model

        public GroqService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _apiKey = configuration["Groq:ApiKey"] ?? throw new ArgumentNullException("Groq API Key not found in configuration");
        }

        public async Task<NutritionAnalysisResponse> AnalyzeRecipeWithStandardResponseAsync(string title, string ingredients, string instructions)
        {
            var prompt = $@"
BẠN LÀ CHUYÊN GIA DINH DƯỠNG. Phân tích dinh dưỡng chính xác tuyệt đối cho công thức sau:
PHÂN TÍCH DINH DƯỠNG CHI TIẾT THEO CÔNG THỨC
Điều chỉnh bảng đúng chuẩn USDA
Công thức: '{title}'
Nguyên liệu: {ingredients}
Hướng dẫn: {instructions}

CÁC BƯỚC THỰC HIỆN VÀ YÊU CẦU NGHIÊM NGẶT:
1. PHÂN TÍCH TỪNG NGUYÊN LIỆU: Phân tích chi tiết calo, protein, carbs, fat, fiber, sugar, sodium cho TỪNG nguyên liệu. Đảm bảo các giá trị dinh dưỡng (theo 100g hoặc đơn vị đo) là CHÍNH XÁC NHẤT theo khoa học dinh dưỡng (ví dụ: USDA).
2. TÍNH TOÁN TỔNG HỢP: Cộng tổng Calo, Protein, Carbs, Fat, Fiber, Sugar, và Sodium của TẤT CẢ các nguyên liệu. (đối với ví dụ các chất dư dầu ăn , không tính hết mà tính ước lượng hấp thụ)
3. ĐẢM BẢO CHÍNH XÁC (Không cộng lệch): Tổng Calo (calories) phải khớp với công thức Calories/g (Protein x 4 + Carbs x 4 + Fat x 9). Các giá trị tổng phải BẰNG CHÍNH XÁC tổng các giá trị lẻ trong 'ingredientBreakdown'.
4. ĐƯA RA KHUYÊN CÁO: Đưa ra lời khuyên, lợi ích, cảnh báo, đối tượng phù hợp, và khuyến nghị sức khỏe dựa trên tổng dinh dưỡng.
5. Tất cả phải đảm bảo chính xác , và không có tính sai số 
6. Bạn phải chia khẩu phân đúng với thức tế ( nghĩa là từng này nguyên liệu làm ra được bao nhiêu khẩu phần á )
7.Lời khuyên ưu tiên để tiếng việt
ĐỊNH DẠNG ĐẦU RA:
CHỈ TRẢ VỀ MỘT KHỐI JSON DUY NHẤT. TUYỆT ĐỐI KHÔNG KÈM BẤT KỲ VĂN BẢN GIẢI THÍCH NÀO KHÁC TRƯỚC HOẶC SAU KHỐI JSON NÀY.

Cấu trúc JSON bắt buộc:
{{
  ""ingredientBreakdown"": [
    {{
      ""name"": ""tên nguyên liệu"",
      ""quantity"": ""số lượng"",
      ""unit"": ""đơn vị"",
      ""calories"": 0,
      ""protein"": 0,
      ""carbs"": 0,
      ""fat"": 0,
      ""fiber"": 0,
      ""sugar"": 0,
      ""sodium"": 0,
      ""notes"": ""Giá trị dinh dưỡng ước tính cho...""
    }}
  ],
  ""calories"": 0,
  ""protein"": 0,
  ""carbs"": 0,
  ""fat"": 0,
  ""fiber"": 0,
  ""sugar"": 0,
  ""sodium"": 0,
  ""servingSize"": ""1 phần"",
  ""benefits"": ""lợi ích sức khỏe"",
  ""warnings"": ""cảnh báo nếu có"",
  ""suitableFor"": ""đối tượng phù hợp"",
  ""recommendations"": ""khuyến nghị"",
  ""allergens"": [""ví dụ"", ""dị ứng 1""],
  ""dietTypes"": [""ví dụ"", ""chế độ ăn 1""]
}}";

            return await GenerateAndParseAsync<NutritionAnalysisResponse>(prompt);
        }

        private async Task<T> GenerateAndParseAsync<T>(string prompt) where T : new()
        {
            var rawResponse = await GenerateTextAsync(prompt);
            var jsonString = ExtractJsonFromResponse(rawResponse);

            if (string.IsNullOrEmpty(jsonString))
            {
                // Note: Original code returned empty T object or partial failure.
                // Request is to throw App Exception on error.
                // But for deserialization failure we might throw AI_RESPONSE_PARSE_ERROR.
                throw new AppException(ErrorCode.AI_RESPONSE_PARSE_ERROR, $"Could not extract JSON from: {rawResponse}");
            }

            try
            {
                var options = new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true,
                    AllowTrailingCommas = true
                };
                var result = JsonSerializer.Deserialize<T>(jsonString, options);

                if (result is NutritionAnalysisResponse nutritionResponse)
                {
                    nutritionResponse.Success = true;
                    nutritionResponse.Message = "Phân tích thành công";
                    return (T)(object)nutritionResponse;
                }

                return result ?? new T();
            }
            catch (JsonException ex)
            {
                throw new AppException(ErrorCode.AI_RESPONSE_PARSE_ERROR, $"JSON Parse Error: {ex.Message}");
            }
        }

        private string ExtractJsonFromResponse(string response)
        {
            var jsonStart = response.IndexOf('{');
            var jsonEnd = response.LastIndexOf('}');

            if (jsonStart < 0 || jsonEnd <= jsonStart) return string.Empty;

            return response.Substring(jsonStart, jsonEnd - jsonStart + 1);
        }

        public async Task<string> ExtractSearchIntentAsync(string query)
        {
            try
            {
                var prompt = $"Trích xuất ý định tìm kiếm từ query: '{query}'. " +
                           "Trả về JSON với các trường: " +
                           "- protein_level (low/medium/high) " +
                           "- goal (weight_loss/muscle_gain/healthy/general) " +
                           "- cuisine (nếu có) " +
                           "- difficulty (easy/medium/hard nếu có) " +
                           "- meal_type (breakfast/lunch/dinner/snack nếu có)";

                return await GenerateTextAsync(prompt);
            }
            catch (Exception ex)
            {
                throw new Exception($"Error extracting search intent: {ex.Message}", ex);
            }
        }

        public async Task<string> FormatSearchResultAsync(List<object> recipes, string intent)
        {
            try
            {
                var prompt = $"Dựa trên kết quả tìm kiếm công thức với ý định: {intent}. " +
                           $"Danh sách công thức: {string.Join(", ", recipes.Select(r => r.ToString()))}. " +
                           "Tạo lời khuyên dinh dưỡng và giải thích lợi ích của các công thức này. " +
                           "Trả về định dạng JSON với: " +
                           "- message (lời khuyên chung) " +
                           "- benefits (lợi ích chính) " +
                           "- recommendations (khuyến nghị cụ thể)";

                return await GenerateTextAsync(prompt);
            }
            catch (Exception ex)
            {
                throw new Exception($"Error formatting search result: {ex.Message}", ex);
            }
        }

        public string GetApiKey()
        {
            return _apiKey;
        }

        public async Task<bool> TestConnectionAsync()
        {
            try
            {
                var testPrompt = "Hello, can you respond with just 'Connection successful'?";
                var response = await GenerateTextAsync(testPrompt);
                return !string.IsNullOrEmpty(response);
            }
            catch
            {

                return false;
            }
        }

        public async Task<string> GenerateTextAsync(string prompt, string? model = null, int? maxTokens = null)
        {
            try
            {
                var requestBody = new
                {
                    model = model ?? _model, // Use specific model if provided, otherwise default to _model
                    messages = new[]
                    {
                        new { role = "user", content = prompt }
                    },
                    temperature = 0.0,
                    max_tokens = maxTokens ?? 8196,
                    top_p = 1,
                    stream = false,
                    stop = (string)null
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                // Add Authorization header
                if (!_httpClient.DefaultRequestHeaders.Contains("Authorization"))
                {
                    _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_apiKey}");
                }
                else
                {
                    _httpClient.DefaultRequestHeaders.Remove("Authorization");
                    _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_apiKey}");
                }

                var response = await _httpClient.PostAsync(_baseUrl, content);

                if (!response.IsSuccessStatusCode)
                {
                    var errorContent = await response.Content.ReadAsStringAsync();
                    throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Groq API error ({response.StatusCode}): {errorContent}");
                }

                var responseContent = await response.Content.ReadAsStringAsync();

                using var doc = JsonDocument.Parse(responseContent);
                var root = doc.RootElement;

                if (root.TryGetProperty("choices", out var choices) && choices.GetArrayLength() > 0)
                {
                    return choices[0].GetProperty("message").GetProperty("content").GetString() ?? "";
                }

                return "";
            }
            catch (AppException) { throw; }
            catch (Exception ex)
            {
                throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Groq GenerateText Error: {ex.Message}");
            }
        }

        public async Task<List<RecipeResponseDto>> FilterAndRankRecipesAsync(string query, List<RecipeResponseDto> candidates)
        {
            try
            {
                // Prepare a simplified list for AI to reduce token usage
                // Now including more context (CookingTime, Difficulty, Tags) for smarter ranking
                var simpleList = candidates.Select(r => new
                {
                    r.Id,
                    r.Title,
                    // r.Description, // Optional: might be too long, but helpful
                    r.CookingTime,
                    r.Difficulty,
                    r.CountryName,
                    Tags = r.Tags.Take(5).ToList(),
                    Ingredients = r.Ingredients.Select(i => i.Name).Take(5).ToList()
                }).ToList();

                var jsonList = JsonSerializer.Serialize(simpleList);

                var prompt = $@"
Bạn là chuyên gia ẩm thực AI thông minh (Smart Chef). 
Yêu cầu người dùng (Query): '{query}'

Danh sách món ăn tiềm năng (Candidates):
{jsonList}

NHIỆM VỤ:
1. Đánh giá kỹ lưỡng các món ăn dựa trên query của người dùng (chú ý cả thời gian nấu, độ khó, nguyên liệu, quốc gia).
2. Xếp hạng (Rank) danh sách các món ăn phù hợp nhất lên đầu.
3. LOẠI BỎ các món hoàn toàn không liên quan (ví dụ: tìm 'món chay' thì phải bỏ món có thịt).
4. Trả về JSON là một mảng các ID món ăn (integer) đã chọn.
Ví dụ: [12, 5, 8]
CHỈ TRẢ VỀ JSON ARRAY, KHÔNG GIẢI THÍCH.
";
                // Use default model (llama-3.3-70b-versatile) which is significantly smarter
                var responseText = await GenerateTextAsync(prompt, "moonshotai/kimi-k2-instruct", 1024);

                // Clean response (remove markdown code blocks if any)
                responseText = responseText.Replace("```json", "").Replace("```", "").Trim();

                var selectedIds = JsonSerializer.Deserialize<List<int>>(responseText);

                if (selectedIds == null) return candidates;

                // Re-construct the list in the order AI suggested
                var result = new List<RecipeResponseDto>();
                foreach (var id in selectedIds)
                {
                    var recipe = candidates.FirstOrDefault(r => r.Id == id);
                    if (recipe != null) result.Add(recipe);
                }

                return result;
            }
            catch (AppException) { throw; }
            catch (Exception ex)
            {
                throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"AI Filter Error: {ex.Message}");
            }
        }
    }
}
