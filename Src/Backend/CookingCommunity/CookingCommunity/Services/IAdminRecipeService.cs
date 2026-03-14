using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using System;
using static System.Collections.Specialized.BitVector32;

namespace CookingCommunity.Services
{
    public interface IAdminRecipeService
    {
        Task<ApiResponse<PagedResponse<RecipeAdminResponse>>> GetRecipesAsync(string? search, string? status, int page, int pageSize);

        Task<ApiResponse<PagedResponse<RecipeAdminResponse>>> GetAdminRecipesAsync(
    string? search,
    string? status,
    DateTime? fromDate,
    DateTime? toDate,
    int page,
    int pageSize);

        Task<ApiResponse<RecipeDetailResponse>> GetRecipeDetailAsync(int id);
        Task<ApiResponse<object>> ApproveRecipeAsync(int id, int moderatorId);
        Task<ApiResponse<object>> RejectRecipeAsync(int id, int moderatorId, CreateApproveRejectRequest request);
        Task<ApiResponse<object>> DeleteRecipeAsync(int id);
        Task<ApiResponse<List<ApprovalResponse>>> GetRecipeHistoryAsync(int recipeId); // THÊM
        Task<ApiResponse<List<ReportResponse>>> GetRecipeReportsAsync(int recipeId); // THÊM


              Task<ApiResponse<PagedResponse<ApprovalResponse>>> GetAdminApprovalHistoryAsync(
    int page, int pageSize, string? search = null, DateTime? fromDate = null, DateTime? toDate = null, string? action = null);

        Task<ApiResponse<object>> HideRecipeAsync(int id, int moderatorId, string reason); // THÊM
        Task<ApiResponse<object>> ResolveReportAsync(int reportId, int moderatorId, bool isValid, string reason);
        Task<ApiResponse<object>> RejectReportAsync(int reportId, int moderatorId, string reason);


        Task<ApiResponse<object>> StartReviewReportAsync(int reportId, int moderatorId);

        Task<ApiResponse<List<GroupedReportResponse>>> GetGroupedReportsAsync();
        Task<ApiResponse<List<GroupedReportResponse>>> GetPendingReportsAsync();

        Task HardDeleteRecipe(int id);


    }
}
