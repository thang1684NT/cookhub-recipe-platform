import { apiClient } from './apiClient';
import type { FavoritesResponse } from '../types/profile.types';

export const fetchFavorites = async (page = 1, pageSize = 12): Promise<FavoritesResponse> => {
    const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize)
    });

    const response = await apiClient.get<FavoritesResponse>(`/api/favorites?${params.toString()}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách yêu thích.');
    }

    return response.data;
};

export const addFavorite = async (recipeId: number): Promise<void> => {
    const response = await apiClient.post(`/api/favorites/${recipeId}`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể thêm vào yêu thích.');
    }
};

export const removeFavorite = async (recipeId: number): Promise<void> => {
    const response = await apiClient.delete(`/api/favorites/${recipeId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa khỏi yêu thích.');
    }
};
