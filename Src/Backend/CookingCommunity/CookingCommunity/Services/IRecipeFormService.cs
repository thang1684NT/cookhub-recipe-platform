using CookingCommunity.DTO.Request;
using Microsoft.AspNetCore.Http;

namespace CookingCommunity.Services
{
    public interface IRecipeFormService
    {
        void PopulateCreateRecipeRequest(HttpRequest httpRequest, CreateRecipeRequestDto request);
        void PopulateUpdateRecipeRequest(HttpRequest httpRequest, UpdateRecipeRequestDto request);
    }
}
