using CookingCommunity.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CookingCommunity.Controllers
{
    [Route("api/favorites")]
    [ApiController]
    public class FavoriteController : ApiBaseController<FavoriteController>
    {
        private readonly IFavoriteService _favoriteService;

        public FavoriteController(
            ILogger<FavoriteController> logger,
            IFavoriteService favoriteService) : base(logger)
        {
            _favoriteService = favoriteService;
        }

        /// <summary>
        /// Lấy danh sách favorites của user hiện tại
        /// </summary>
        [Authorize]
        [HttpGet]
        public Task<IActionResult> GetMyFavorites([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _favoriteService.GetUserFavoritesAsync(userId, page, pageSize);
            });
        }

        /// <summary>
        /// Thêm recipe vào favorites
        /// </summary>
        [Authorize]
        [HttpPost("{recipeId}")]
        public Task<IActionResult> AddFavorite(int recipeId)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _favoriteService.AddFavoriteAsync(userId, recipeId);
            });
        }

        /// <summary>
        /// Xóa recipe khỏi favorites
        /// </summary>
        [Authorize]
        [HttpDelete("{recipeId}")]
        public Task<IActionResult> RemoveFavorite(int recipeId)
        {
            return SafeAction(async () =>
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                return await _favoriteService.RemoveFavoriteAsync(userId, recipeId);
            });
        }
    }
}

