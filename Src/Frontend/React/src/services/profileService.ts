import { apiClient } from './apiClient';
import type { FavoritesResponse, RecipeListResponse, RecipeSummary, UserProfile } from '../types/profile.types';

export interface RecipeQueryOptions {
    status?: string;
    page?: number;
    pageSize?: number;
}

const buildQueryString = (params: Record<string, string | number | undefined>) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        searchParams.append(key, String(value));
    });
    const query = searchParams.toString();
    return query ? `?${query}` : '';
};

export const getCurrentProfile = async (): Promise<UserProfile> => {
    const response = await apiClient.get<UserProfile>('/api/users/me');
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải thông tin người dùng.');
    }
    return response.data;
};

export const getProfileById = async (userId: string | number): Promise<UserProfile> => {
    const response = await apiClient.get<UserProfile>(`/api/users/${userId}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải hồ sơ người dùng.');
    }
    return response.data;
};

export const getMyRecipes = async (options: RecipeQueryOptions = {}): Promise<RecipeListResponse> => {
    const query = buildQueryString({
        status: options.status,
        pageNumber: options.page ?? 1,
        pageSize: options.pageSize ?? 6
    });
    const response = await apiClient.get<RecipeListResponse>(`/api/recipes/my-recipes${query}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách công thức.');
    }
    return response.data;
};

export const getMyFavorites = async (page = 1, pageSize = 12): Promise<FavoritesResponse> => {
    const query = buildQueryString({ page, pageSize });
    const response = await apiClient.get<FavoritesResponse>(`/api/favorites${query}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách yêu thích.');
    }
    return response.data;
};

export const followUser = async (userId: number | string): Promise<void> => {
    const response = await apiClient.post(`/api/follows/${userId}`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể theo dõi người dùng.');
    }
};

export const unfollowUser = async (userId: number | string): Promise<void> => {
    const response = await apiClient.delete(`/api/follows/${userId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể hủy theo dõi người dùng.');
    }
};

export const normalizeRecipeSummary = (recipe: RecipeSummary): RecipeSummary => ({
    id: recipe.id,
    title: recipe.title ?? 'Không rõ tên',
    description: recipe.description ?? '',
    thumbnailUrl: recipe.thumbnailUrl ?? '',
    difficulty: recipe.difficulty ?? 'MEDIUM',
    cookingTime: recipe.cookingTime ?? 0,
    servingSize: recipe.servingSize ?? 0,
    favoriteCount: recipe.favoriteCount ?? (recipe as any).likesCount ?? 0,
    ratingCount: recipe.ratingCount ?? 0,
    averageRating: recipe.averageRating ?? 0,
    status: recipe.status ?? 'DRAFT',
    createdAt: recipe.createdAt
});
