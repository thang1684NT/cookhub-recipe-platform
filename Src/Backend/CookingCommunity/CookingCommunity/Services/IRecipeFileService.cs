using CookingCommunity.Models;
using Microsoft.AspNetCore.Http;

namespace CookingCommunity.Services
{
    public interface IRecipeFileService
    {
        Task<string> UploadFileAsync(IFormFile file, string folderPath, string fileName);
        Task<string> UploadThumbnailAsync(IFormFile file, int recipeId);
        Task<List<string>> UploadRecipeImagesAsync(List<IFormFile> files, int recipeId, int startIndex = 0);
        Task<List<string>> UploadStepImagesAsync(List<IFormFile> files, int recipeId, int stepId, int stepNumber);
        Task<string> UploadVideoAsync(IFormFile file, int recipeId);
        void DeleteFile(string filePath);
        void DeleteRecipeFiles(Recipe recipe);
    }
}
