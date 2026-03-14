using CookingCommunity.Exceptions;
using CookingCommunity.Models;
using Microsoft.AspNetCore.Http;

namespace CookingCommunity.Services
{
    public class RecipeFileService : IRecipeFileService
    {
        private readonly IWebHostEnvironment _env;
        private readonly ILogger<RecipeFileService> _logger;

        public RecipeFileService(IWebHostEnvironment env, ILogger<RecipeFileService> logger)
        {
            _env = env;
            _logger = logger;
        }

        public async Task<string> UploadFileAsync(IFormFile file, string folderPath, string fileName)
        {
            if (file == null || file.Length == 0)
                throw new AppException(ErrorCode.BAD_REQUEST, "File is empty");

            // Validate file type
            var allowedExtensions = new[]
  { 
    // Image formats
    ".jpg", ".jpeg", ".png", ".gif", ".webp",
    ".bmp", ".svg", ".tiff", ".tif", ".ico",
    ".jfif", ".pjpeg", ".pjp", ".avif", ".heic", ".heif",
    
    // Video formats
    ".mp4", ".mov", ".avi", ".wmv", ".flv",
    ".webm", ".mkv", ".m4v", ".mpeg", ".mpg",
    ".3gp", ".ogv", ".vob", ".ts"
};
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExtensions.Contains(extension))
                throw new AppException(ErrorCode.BAD_REQUEST, "Invalid file type");

            // Validate file size (10MB for images, 100MB for videos)
            var maxSize = extension.StartsWith(".mp") || extension == ".mov" || extension == ".avi"
                ? 100 * 1024 * 1024
                : 10 * 1024 * 1024;
            if (file.Length > maxSize)
                throw new AppException(ErrorCode.BAD_REQUEST, "File size exceeds limit");

            var uploadsBasePath = Path.Combine(_env.ContentRootPath, "uploads");
            var uploadPath = Path.Combine(uploadsBasePath, folderPath);

            Directory.CreateDirectory(uploadPath);
            _logger.LogInformation("Uploading file to: {UploadPath}", uploadPath);

            var uniqueFileName = $"{fileName}{extension}";
            var filePath = Path.Combine(uploadPath, uniqueFileName);

            try
            {
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var relativePath = $"/uploads/{folderPath}/{uniqueFileName}";
                _logger.LogInformation("File uploaded successfully: {RelativePath}", relativePath);
                return relativePath;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to upload file to: {FilePath}", filePath);
                throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to upload file: " + ex.Message);
            }
        }

        public async Task<string> UploadThumbnailAsync(IFormFile file, int recipeId)
        {
            return await UploadFileAsync(file, $"recipes/{recipeId}", "thumbnail");
        }

        public async Task<List<string>> UploadRecipeImagesAsync(List<IFormFile> files, int recipeId, int startIndex = 0)
        {
            var imageUrls = new List<string>();
            for (int i = 0; i < files.Count; i++)
            {
                var imageUrl = await UploadFileAsync(
                    files[i],
                    $"recipes/{recipeId}",
                    $"image-{startIndex + i + 1}");
                imageUrls.Add(imageUrl);
            }
            return imageUrls;
        }

        public async Task<List<string>> UploadStepImagesAsync(List<IFormFile> files, int recipeId, int stepId, int stepNumber)
        {
            var imageUrls = new List<string>();
            for (int i = 0; i < files.Count; i++)
            {
                var imageUrl = await UploadFileAsync(
                    files[i],
                    $"recipes/{recipeId}/steps/{stepId}",
                    $"step-{stepNumber}-{i + 1}");
                imageUrls.Add(imageUrl);
            }
            return imageUrls;
        }

        public async Task<string> UploadVideoAsync(IFormFile file, int recipeId)
        {
            return await UploadFileAsync(file, $"recipes/{recipeId}/videos", $"video-{Guid.NewGuid()}");
        }

        public void DeleteFile(string filePath)
        {
            try
            {
                if (string.IsNullOrEmpty(filePath))
                    return;

                var relativePath = filePath.TrimStart('/');
                var fullPath = Path.Combine(_env.ContentRootPath, relativePath);

                if (File.Exists(fullPath))
                {
                    File.Delete(fullPath);
                    _logger.LogInformation("Deleted file: {FilePath}", fullPath);
                }
                else
                {
                    _logger.LogWarning("File not found for deletion: {FilePath}", fullPath);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to delete file: {FilePath}", filePath);
            }
        }

        public void DeleteRecipeFiles(Recipe recipe)
        {
            if (!string.IsNullOrEmpty(recipe.ThumbnailUrl))
                DeleteFile(recipe.ThumbnailUrl);

            if (recipe.RecipeImages != null)
            {
                foreach (var image in recipe.RecipeImages)
                {
                    DeleteFile(image.ImageUrl);
                }
            }

            if (recipe.RecipeVideos != null)
            {
                foreach (var video in recipe.RecipeVideos)
                {
                    DeleteFile(video.VideoUrl);
                }
            }

            if (recipe.RecipeSteps != null)
            {
                foreach (var step in recipe.RecipeSteps)
                {
                    if (step.RecipeStepImages != null)
                    {
                        foreach (var stepImage in step.RecipeStepImages)
                        {
                            DeleteFile(stepImage.ImageUrl);
                        }
                    }
                }
            }
        }
    }
}
