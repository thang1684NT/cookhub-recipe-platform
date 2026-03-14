import { apiClient } from './apiClient';
import type { RateRecipeInput, RatingResponse, RatingSummary } from '../types/rating.types';

export const getRatingSummary = async (recipeId: number): Promise<RatingSummary> => {
    const response = await apiClient.get<RatingSummary>(`/api/ratings/summary/${recipeId}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải thống kê đánh giá.');
    }
    return response.data;
};

export const getMyRating = async (recipeId: number): Promise<RatingResponse | null> => {
    const response = await apiClient.get<RatingResponse | null>(`/api/ratings/my/${recipeId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải đánh giá của bạn.');
    }
    return response.data ?? null;
};

export const rateRecipe = async (payload: RateRecipeInput): Promise<RatingResponse> => {
    const response = await apiClient.post<RatingResponse>('/api/ratings', payload);
    if ((response.status !== 200 && response.status !== 201) || !response.data) {
        throw new Error(response.message || 'Không thể gửi đánh giá.');
    }
    return response.data;
};

export const deleteRating = async (recipeId: number): Promise<void> => {
    const response = await apiClient.delete(`/api/ratings/${recipeId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa đánh giá.');
    }
};
