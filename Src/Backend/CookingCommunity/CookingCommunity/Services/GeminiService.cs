using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using CookingCommunity.DTO.Response;
using System.Collections.Generic;
using CookingCommunity.Exceptions;

namespace CookingCommunity.Services
{
    public class GeminiService : IGeminiService
    {
        private readonly HttpClient _httpClient;
        private readonly string _apiKey;
        public GeminiService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _apiKey = configuration["Gemini:ApiKey"] ?? throw new ArgumentNullException("Gemini API Key not found in configuration");
        }


        public async Task<float[]> GetEmbeddingAsync(string text)
        {
            try
            {
                var embeddingUrl = "https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent";
                var url = $"{embeddingUrl}?key={_apiKey}";

                var requestBody = new
                {
                    content = new
                    {
                        parts = new[] { new { text = text } }
                    }
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync(url, content);

                if (!response.IsSuccessStatusCode)
                {
                    var errorContent = await response.Content.ReadAsStringAsync();
                    throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Gemini Embedding API error ({response.StatusCode}): {errorContent}");
                }

                var responseContent = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(responseContent);
                
                if (doc.RootElement.TryGetProperty("embedding", out var embeddingElement) && 
                    embeddingElement.TryGetProperty("values", out var valuesElement))
                {
                    var values = valuesElement.EnumerateArray()
                        .Select(x => x.GetSingle())
                        .ToArray();
                    return values;
                }

                throw new AppException(ErrorCode.AI_RESPONSE_PARSE_ERROR);
            }
            catch (AppException) { throw; }
            catch (Exception ex)
            {
                throw new AppException(ErrorCode.AI_SERVICE_ERROR, $"Gemini GetEmbedding Error: {ex.Message}");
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
                var testText = "Connection test";
                var embedding = await GetEmbeddingAsync(testText);
                return embedding != null && embedding.Length > 0;
            }
            catch
            {
                return false;
            }
        }
    }
}

