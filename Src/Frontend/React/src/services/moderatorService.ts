import { apiClient } from './apiClient';
import type { ModeratorRecipeDetail, ModeratorRecipeList } from '../types/moderator.types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';

/**
 * Query parameters used to request moderator recipe lists.
 * - `page`/`pageSize` control paging.
 * - `search` is an optional text filter applied to title/description.
 * - `status` accepts frontend short values and is translated to backend format.
 * - `categoryId` filters by recipe category id.
 * - `sortBy` controls ordering on the backend when supported.
 */
export interface RecipeQuery {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: 'all' | 'pending' | 'approved' | 'rejected' | 'reported';
    categoryId?: number;
    sortBy?: 'newest' | 'oldest';
}

const buildQueryString = (query: RecipeQuery) => {
    const params = new URLSearchParams();
    params.append('page', String(query.page ?? 1));
    params.append('pageSize', String(query.pageSize ?? 10));
    if (query.search) params.append('search', query.search);
    if (query.status && query.status !== 'all') {
        // Convert frontend status to backend status format
        const backendStatus = query.status.toUpperCase();
        params.append('status', backendStatus);
    }
    if (query.categoryId) {
        params.append('categoryId', String(query.categoryId));
    }
    if (query.sortBy) {
        params.append('sortBy', String(query.sortBy));
    }
    return params.toString();
};

// Backend response format (can be PascalCase or camelCase depending on JSON serialization)
interface BackendRecipeListResponse {
    recipes?: Array<{
        id: number;
        title: string;
        description?: string;
        thumbnailUrl?: string;
        authorId: number;
        authorName?: string;
        cookingTime?: number;
        servingSize?: number;
        difficulty?: string;
        status: string;
        createdAt?: string;
        updatedAt?: string;
        favoriteCount: number;
        ratingCount: number;
        averageRating?: number;
        commentCount?: number;
        reportCount?: number;
    }>;
    Recipes?: Array<{
        Id: number;
        Title: string;
        Description?: string;
        ThumbnailUrl?: string;
        AuthorId: number;
        AuthorName?: string;
        CookingTime?: number;
        ServingSize?: number;
        Difficulty?: string;
        Status: string;
        CreatedAt?: string;
        UpdatedAt?: string;
        FavoriteCount: number;
        RatingCount: number;
        AverageRating?: number;
        CommentCount?: number;
        ReportCount?: number;
    }>;
    totalCount?: number;
    TotalCount?: number;
    pageNumber?: number;
    PageNumber?: number;
    pageSize?: number;
    PageSize?: number;
    totalPages?: number;
    TotalPages?: number;
}

export const getModeratorRecipes = async (query: RecipeQuery = {}): Promise<ModeratorRecipeList> => {
    // Build query string from provided filters and send request to moderator endpoint.
    // The backend may accept PascalCase or camelCase JSON; mapping below handles both.
    const qs = buildQueryString(query);
    const response = await apiClient.get<BackendRecipeListResponse>(`/api/moderator/recipes?${qs}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách công thức chờ duyệt.');
    }
    
    // Map backend response to frontend format (handle both PascalCase and camelCase)
    const backendData = response.data;
    const recipes = backendData.recipes || backendData.Recipes || [];
    const totalCount = backendData.totalCount ?? backendData.TotalCount ?? 0;
    const pageNumber = backendData.pageNumber ?? backendData.PageNumber ?? 1;
    const pageSize = backendData.pageSize ?? backendData.PageSize ?? 10;
    
    return {
        data: recipes.map((recipe: any) => {
            const thumbnailUrl = recipe.thumbnailUrl ?? recipe.ThumbnailUrl ?? '';
            // Attempt to derive a primary category id for summary items. Backend
            // may provide a single `categoryId`, or a `categories` array. We try
            // both PascalCase and camelCase variants and pick the first category
            // id when available to enable client-side filtering.
            // Backend may provide categories in multiple shapes:
            // - a single `categoryId`/`CategoryId`
            // - an array `categories`/`Categories` of objects with `id`/`Id`
            // - an array `categoryIds`/`CategoryIds` of primitive ids
            const categoriesArray = recipe.categories ?? recipe.Categories ?? undefined;
            const categoryIdsArray = recipe.categoryIds ?? recipe.CategoryIds ?? undefined;
            const firstFromArray = Array.isArray(categoryIdsArray)
                ? (categoryIdsArray[0] ?? undefined)
                : Array.isArray(categoriesArray)
                    ? (categoriesArray[0]?.id ?? categoriesArray[0]?.Id)
                    : undefined;

            const rawPrimary = recipe.categoryId ?? recipe.CategoryId ?? firstFromArray ?? undefined;
            const primaryCategoryId = rawPrimary !== undefined && rawPrimary !== null ? (Number(rawPrimary) || undefined) : undefined;

            // Normalize categories array if present so frontend can use it for filtering.
            const rawCats = recipe.categories ?? recipe.Categories ?? undefined;
            const rawCatIds = recipe.categoryIds ?? recipe.CategoryIds ?? undefined;
            const categoriesNormalized = Array.isArray(rawCats)
                ? rawCats.map((c: any) => ({ id: c.id ?? c.Id, name: c.name ?? c.Name }))
                : Array.isArray(rawCatIds)
                    ? rawCatIds.map((id: any) => ({ id: Number(id), name: '' }))
                    : [];

            return {
                id: recipe.id ?? recipe.Id,
                title: recipe.title ?? recipe.Title,
                description: recipe.description ?? recipe.Description,
                thumbnailUrl: thumbnailUrl ? `${API_BASE_URL}${thumbnailUrl}` : '',
                categoryId: primaryCategoryId,
                categories: categoriesNormalized,
                authorUsername: recipe.authorName ?? recipe.AuthorName ?? '',
                authorAvatar: '', // Backend doesn't provide this
                status: recipe.status ?? recipe.Status,
                createdAt: recipe.createdAt ?? recipe.CreatedAt ?? new Date().toISOString(),
                likeCount: recipe.favoriteCount ?? recipe.FavoriteCount ?? 0,
                commentCount: recipe.commentCount ?? recipe.CommentCount ?? 0,
                reportCount: recipe.reportCount ?? recipe.ReportCount ?? 0,
                cookingTime: recipe.cookingTime ?? recipe.CookingTime
            };
        }),
        total: totalCount,
        page: pageNumber,
        pageSize: pageSize
    };
};

export const getModeratorRecipeDetail = async (id: number): Promise<ModeratorRecipeDetail> => {
    /**
     * Fetch recipe details for moderator review.
     * This call returns a rich recipe payload used by the moderator UI.
     * We defensively normalize common variations (Pascal/camel case) and
     * prefix relative media paths with the configured `API_BASE_URL`.
     */
    const response = await apiClient.get<ModeratorRecipeDetail>(`/api/moderator/recipes/${id}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải chi tiết công thức.');
    }
    const data = response.data;
    // Normalize/defensively map fields that may come in PascalCase or camelCase
    const thumbnail = data.thumbnailUrl ?? (data as any).ThumbnailUrl ?? '';
    const rawSteps = data.steps ?? (data as any).steps ?? (data as any).Steps ?? [];
    const mappedSteps = Array.isArray(rawSteps)
        ? rawSteps.map((step: any) => ({
              ...step,
              id: step.id ?? step.Id,
              stepNumber: step.stepNumber ?? step.StepNumber ?? step.order ?? step.Order,
              title: step.title ?? step.Title,
              description: step.description ?? step.Description,
              estimatedTime: step.estimatedTime ?? step.EstimatedTime,
              images: (step.images ?? step.Images ?? []).map((si: any) => ({
                  id: si.id ?? si.Id,
                  imageUrl: si.imageUrl ? `${API_BASE_URL}${si.imageUrl}` : si.imageUrl ?? si.ImageUrl ? `${API_BASE_URL}${si.ImageUrl}` : ''
              }))
          }))
        : [];

    const images = (data.images ?? (data as any).Images ?? []).map((img: any) => ({
        id: img.id ?? img.Id,
        imageUrl: img.imageUrl ? `${API_BASE_URL}${img.imageUrl}` : img.imageUrl ?? img.ImageUrl ? `${API_BASE_URL}${img.ImageUrl}` : ''
    }));

    const videos = (data.videos ?? (data as any).Videos ?? []).map((v: any) => ({
        id: v.id ?? v.Id,
        videoUrl: v.videoUrl ? `${API_BASE_URL}${v.videoUrl}` : v.videoUrl ?? v.VideoUrl ? `${API_BASE_URL}${v.VideoUrl}` : ''
    }));

    return {
        ...data,
        thumbnailUrl: thumbnail ? `${API_BASE_URL}${thumbnail}` : thumbnail,
        steps: mappedSteps,
        images,
        videos,
        categories: data.categories ?? (data as any).Categories,
        tags: data.tags ?? (data as any).Tags
    } as unknown as ModeratorRecipeDetail;
};

export const approveModeratorRecipe = async (id: number): Promise<void> => {
    // Approve a pending recipe. Server returns non-200 on failure.
    const response = await apiClient.post(`/api/moderator/recipes/${id}/approve`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể duyệt công thức.');
    }
};

export const rejectModeratorRecipe = async (id: number, reason: string): Promise<void> => {
    // Reject a pending recipe and provide a reason that will be sent to the backend.
    const payload = { reason };
    const response = await apiClient.post(`/api/moderator/recipes/${id}/reject`, payload);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể từ chối công thức.');
    }
};

export const getReports = async (page: number = 1, pageSize: number = 10, search?: string, typeFilter?: string, statusFilter?: string): Promise<any> => {
    // Retrieve paged reports for moderator review. Supports optional search, type and status filters.
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('pageSize', String(pageSize));
    if (search) params.append('search', search);
    if (typeFilter) params.append('type', typeFilter);
    if (statusFilter) params.append('status', statusFilter);
    
    const response = await apiClient.get<any>(`/api/moderator/reports?${params.toString()}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách báo cáo.');
    }
    return response.data;
};

export const startReviewReport = async (reportId: number): Promise<void> => {
    // Mark a report as "in review" so that moderators can claim it.
    const response = await apiClient.post(`/api/moderator/reports/${reportId}/start`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể bắt đầu xem xét báo cáo.');
    }
};

export const resolveReport = async (reportId: number, isValid: boolean, reason: string): Promise<void> => {
    // Resolve a report. `isValid` indicates whether the report is accepted;
    // `reason` provides contextual information saved on the server.
    const response = await apiClient.post(`/api/moderator/reports/${reportId}/resolve`, { 
        isValid, 
        reason 
    });
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xử lý báo cáo.');
    }
};

export const banUser = async (userId: number): Promise<void> => {
    // Ban a user (moderator action). Backend enforces policy and returns non-200 on failure.
    const response = await apiClient.post(`/api/moderator/users/${userId}/ban`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể cấm tài khoản.');
    }
};

export interface DashboardStatistics {
    totalReports: number;
    approvedRecipes: number;
    pendingRecipes: number;
    rejectedRecipes: number;
    dailyReports: Array<{ date: string; count: number }>;
    recipeStatusDistribution: Array<{ status: string; count: number }>;
    reportTypeDistribution?: Array<{ type: string; count: number }>;
    topViolators?: Array<{ username: string; violationCount: number }>;
    topTrustScores?: Array<{ username: string; trustScore: number }>;
}

export const getDashboardStatistics = async (dateFilter: 'today' | 'month' | 'year' = 'today', view: 'personal' | 'global' = 'personal'): Promise<DashboardStatistics> => {
    // Fetch dashboard statistics for moderator overview. `view` toggles personal/global aggregation.
    const params = new URLSearchParams();
    params.append('dateFilter', dateFilter);
    params.append('view', view);
    const response = await apiClient.get<any>(`/api/moderator/dashboard/statistics?${params.toString()}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải thống kê dashboard.');
    }
    
    const data = response.data;
    return {
        totalReports: data.totalReports ?? data.TotalReports ?? 0,
        approvedRecipes: data.approvedRecipes ?? data.ApprovedRecipes ?? 0,
        pendingRecipes: data.pendingRecipes ?? data.PendingRecipes ?? 0,
        rejectedRecipes: data.rejectedRecipes ?? data.RejectedRecipes ?? 0,
        dailyReports: (data.dailyReports ?? data.DailyReports ?? []).map((item: any) => ({
            date: item.date ?? item.Date ?? '',
            count: item.count ?? item.Count ?? 0
        })),
        recipeStatusDistribution: (data.recipeStatusDistribution ?? data.RecipeStatusDistribution ?? []).map((item: any) => ({
            status: item.status ?? item.Status ?? '',
            count: item.count ?? item.Count ?? 0
        })),
        reportTypeDistribution: (data.reportTypeDistribution ?? data.ReportTypeDistribution ?? []).map((item: any) => ({
            type: item.type ?? item.Type ?? '',
            count: item.count ?? item.Count ?? 0
        })),
        topViolators: (data.topViolators ?? data.TopViolators ?? []).map((item: any) => ({
            username: item.username ?? item.Username ?? '',
            violationCount: item.violationCount ?? item.ViolationCount ?? 0
        })),
        topTrustScores: (data.topTrustScores ?? data.TopTrustScores ?? []).map((item: any) => ({
            username: item.username ?? item.Username ?? '',
            trustScore: item.trustScore ?? item.TrustScore ?? 0
        }))
    };
};
