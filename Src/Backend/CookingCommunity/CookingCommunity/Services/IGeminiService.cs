using CookingCommunity.DTO.Response;

namespace CookingCommunity.Services
{
    public interface IGeminiService
    {
        Task<float[]> GetEmbeddingAsync(string text);
        Task<bool> TestConnectionAsync();
        string GetApiKey();
    }
}
