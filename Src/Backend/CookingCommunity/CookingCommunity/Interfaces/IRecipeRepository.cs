using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface IRecipeRepository
    {
        Task<PagedResponse<Recipe>> GetAdminRecipesAsync(string? search, string? status, int page, int pageSize);

        /// <summary>
        /// </summary>
        Task<PagedResponse<Recipe>> GetRecipesFromAdminAsync(
            string? search,
            string? status,
            DateTime? fromDate,
            DateTime? toDate,
            int page,
            int pageSize);

        /// <summary>
        /// Lấy chi tiết công thức DẠNG ENTITY ĐẦY ĐỦ (có Ingredients, Steps, Images...)
        /// → Dùng trong Admin khi cần map chi tiết
        /// </summary>
        Task<Recipe?> GetRecipeDetailEntityAsync(int id);

        /// <summary>
        /// Lấy chi tiết công thức DẠNG DTO (giữ lại cho tương thích cũ hoặc frontend user)
        /// </summary>
        Task<RecipeDetailResponse?> GetRecipeDetailAsync(int id);

        /// <summary>
        /// Lịch sử duyệt/từ chối toàn hệ thống (có filter mạnh: search, ngày, action)
        /// </summary>
        Task<PagedResponse<Approval>> GetApprovalHistoryAsync(
            int page,
            int pageSize,
            string? search = null,
            DateTime? fromDate = null,
            DateTime? toDate = null,
            string? action = null);

        /// <summary>
        /// Lấy danh sách báo cáo đã xử lý (RESOLVED/REJECTED) - dùng cho trang lịch sử xử lý report
        /// </summary>
        Task<PagedResponse<Report>> GetProcessedReportsAsync(
            int page,
            int pageSize,
            string? search,
            DateTime? fromDate,
            DateTime? toDate,
            string? action);

        // ==================== MODERATION ACTIONS ====================

        Task<bool> UpdateStatusAsync(int id, string status, int moderatorId, string? reason = null);
        Task<bool> DeleteAsync(int id);
        Task<bool> HideRecipeAsync(int id, int moderatorId, string reason);
        Task<Recipe?> GetByIdAsync(int id);

        // ==================== HISTORY & REPORTS ====================

        Task<List<Approval>> GetRecipeHistoryAsync(int recipeId);
        Task<List<Report>> GetRecipeReportsAsync(int recipeId);

        // ==================== PUBLIC / USER AREA ====================

        Task<IEnumerable<Recipe>> GetRecipesAsync(
            int? userId = null,
            string? search = null,
            int? countryId = null,
            string? difficulty = null,
            int? categoryId = null,
            int? tagId = null,
            string? status = null,
            string? sortBy = null,
            int page = 1,
            int pageSize = 10);

        Task<Recipe?> GetRecipeByIdAsync(int id);
        Task<int> GetRecipesCountAsync(
            int? userId = null,
            string? search = null,
            int? countryId = null,
            string? difficulty = null,
            int? categoryId = null,
            int? tagId = null,
            string? status = null);

        Task<IEnumerable<Recipe>> GetTopRecipesAsync(string? sortBy = null, int limit = 10);

        void Add<TEntity>(TEntity entity) where TEntity : class;
        void AddRange<TEntity>(IEnumerable<TEntity> entities) where TEntity : class;
        void Remove<TEntity>(TEntity entity) where TEntity : class;
        void RemoveRange<TEntity>(IEnumerable<TEntity> entities) where TEntity : class;
        Task SaveChangesAsync();
        Task<RecipeListResponseDto> GetRecipesForModerationAsync(string? search, string? status, int? categoryId, string? sortBy, int page, int pageSize, int? moderatorId = null);


        Task HardDeleteRecipe(int id);

    }
}