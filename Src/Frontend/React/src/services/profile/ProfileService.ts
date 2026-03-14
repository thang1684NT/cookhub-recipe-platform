// src/services/ProfileService.ts

import { apiClient } from '../apiClient';
import type { ApiResponse } from '../../types/auth.types';

export interface User {
    id: string;
    fullName: string;
    username: string;
    email: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER';
    dateOfBirth?: string;
    bio?: string;
    avatarUrl?: string;
    level?: 'NEW' | 'VERIFIED' | 'TRUSTED';
    trustScore?: number;
    recipesCount?: number;
    followersCount?: number;
    followingCount?: number;
    likesCount?: number;
    favoriteCount?: number;
    status?: string;
    roleId?: number;
    isFollowing?: boolean;
}

export interface UpdateProfileData {
    fullName: string;
    username: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | '';
    dateOfBirth?: string | null;
    bio?: string;
}

export interface ChangePasswordData {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export interface Recipe {
    id: string;
    title: string;
    description?: string;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
    cookingTime?: number;
    servingSize?: number;
    status?: 'APPROVED' | 'PENDING' | 'REJECTED' | 'DRAFT' | 'HIDDEN';
    thumbnailUrl?: string;
    favoriteCount?: number;
    averageRating?: number;
    ratingCount?: number;
    commentsCount?: number;
    createdAt?: string;
    updatedAt?: string;
    isFavorited?: boolean;
    authorName?: string;
    countryName?: string;
    tags?: string[];
    rejectionReason?: string;
}

export interface FollowUser {
    id: number;
    username: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER';
    dateOfBirth?: string;
    bio?: string;
    level?: 'NEW' | 'VERIFIED' | 'TRUSTED';
    trustScore?: number;
    status?: string;
    createdAt?: string;
    roleName?: string;
}

export interface UserActivityLog {
    id: number;
    userId: number;
    activityType: string;
    pointsChanged: number;
    description: string | null;
    createdAt: string;
}
export interface UserActivity {
    id: number;
    activityType: string;
    targetType: string;
    targetId: number;
    recipeId?: number;
    description: string;
    createdAt: string;
}

export interface UserActivitiesResponse {
    activities: UserActivity[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

class ProfileService {
    async getFollowers(userId?: number, page: number = 1): Promise<FollowUser[]> {
        try {
            const searchParams = new URLSearchParams({
                page: String(page),
                pageSize: '10'
            });
            if (userId) {
                searchParams.append('userId', String(userId));
            }

            const result = await apiClient.get<any>(`/api/follows/followers?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                return Array.isArray(result.data) ? result.data : [];
            }

            return [];
        } catch (error) {
            console.error('Get followers error:', error);
            return [];
        }
    }

    // Get following list - with optional userId parameter
    async getFollowing(userId?: number, page: number = 1): Promise<FollowUser[]> {
        try {
            const searchParams = new URLSearchParams({
                page: String(page),
                pageSize: '10'
            });

            // Add userId if provided
            if (userId) {
                searchParams.append('userId', String(userId));
            }

            const result = await apiClient.get<any>(`/api/follows/following?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                return Array.isArray(result.data) ? result.data : [];
            }

            return [];
        } catch (error) {
            console.error('Get following error:', error);
            return [];
        }
    }


    // Unfollow user
    async unfollowUser(userId: number): Promise<boolean> {
        try {
            const result = await apiClient.delete(`/api/follows/${userId}`);
            return result.status === 200;
        } catch (error) {
            console.error('Unfollow user error:', error);
            return false;
        }
    }
    // Get current user profile
    async getProfile(): Promise<User | null> {
        try {
            const result = await apiClient.get<User>('/api/users/me');

            if (result.status === 200 && result.data) {
                return result.data;
            }
            return null;
        } catch (error) {
            console.error('Get profile error:', error);
            return null;
        }
    }

    // Get public user profile
    async getPublicProfile(userId: number): Promise<User | null> {
        try {
            const result = await apiClient.get<User>(`/api/users/${userId}`);
            if (result.status === 200 && result.data) {
                return result.data;
            }
            return null;
        } catch (error) {
            console.error('Get public profile error:', error);
            return null;
        }
    }

    // Get public user recipes
    async getPublicUserRecipes(userId: number, params?: {
        page?: number;
        pageSize?: number;
        status?: string;
    }): Promise<Recipe[]> {
        try {
            const searchParams = new URLSearchParams({
                page: String(params?.page || 1),
                pageSize: String(params?.pageSize || 10),
                status: params?.status || 'APPROVED'
            });

            const result = await apiClient.get<any>(`/api/users/${userId}/recipes?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                const recipesData = Array.isArray(result.data)
                    ? result.data
                    : (result.data.recipes || result.data.items || []);

                return recipesData.map(this.mapRecipeFromApi);
            }
            return [];
        } catch (error) {
            console.error('Get public user recipes error:', error);
            return [];
        }
    }

    // Update profile information
    async updateProfile(data: UpdateProfileData): Promise<ApiResponse<User>> {
        try {
            const result = await apiClient.put<User>('/api/users/me', data);
            return result;
        } catch (error) {
            console.error('Update profile error:', error);
            return {
                status: 500,
                message: 'Không thể cập nhật thông tin. Vui lòng thử lại.'
            };
        }
    }

    // Change password
    async changePassword(data: ChangePasswordData): Promise<ApiResponse<any>> {
        try {
            const result = await apiClient.post('/api/auth/change-password', data);
            return result;
        } catch (error) {
            console.error('Change password error:', error);
            return {
                status: 500,
                message: 'Không thể đổi mật khẩu. Vui lòng thử lại.'
            };
        }
    }

    // Upload avatar
    async uploadAvatar(file: File): Promise<ApiResponse<User>> {
        try {
            if (!file.type.startsWith('image/')) {
                return {
                    status: 400,
                    message: 'Vui lòng chọn file ảnh hợp lệ'
                };
            }

            if (file.size > 5 * 1024 * 1024) {
                return {
                    status: 400,
                    message: 'Kích thước file không được vượt quá 5MB'
                };
            }

            const formData = new FormData();
            formData.append('avatarFile', file);

            const result = await apiClient.postForm<User>('/api/users/me/avatar', formData);
            return result;
        } catch (error) {
            console.error('Upload avatar error:', error);
            return {
                status: 500,
                message: 'Không thể cập nhật ảnh đại diện. Vui lòng thử lại.'
            };
        }
    }

    // Get user's recipes
    async getUserRecipes(params?: {
        page?: number;
        pageSize?: number;
        sortBy?: string;
        status?: string;
    }): Promise<Recipe[]> {
        try {
            const searchParams = new URLSearchParams({
                page: String(params?.page || 1),
                pageSize: String(params?.pageSize || 50),
                ...(params?.sortBy && { sortBy: params.sortBy }),
                ...(params?.status && { status: params.status })
            });

            const result = await apiClient.get<any>(`/api/recipes/my-recipes?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                const recipesData = Array.isArray(result.data)
                    ? result.data
                    : (result.data.recipes || result.data.items || []);

                return recipesData.map(this.mapRecipeFromApi);
            }

            return [];
        } catch (error) {
            console.error('Get user recipes error:', error);
            return [];
        }
    }

    // Get user's favorite recipes
    async getFavoriteRecipes(params?: {
        page?: number;
        pageSize?: number;
    }): Promise<Recipe[]> {
        try {
            const searchParams = new URLSearchParams({
                page: String(params?.page || 1),
                pageSize: String(params?.pageSize || 50)
            });

            const result = await apiClient.get<any>(`/api/favorites?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                const recipesData = result.data.recipes || result.data || [];
                return Array.isArray(recipesData) ? recipesData.map(this.mapRecipeFromApi) : [];
            }

            return [];
        } catch (error) {
            console.error('Get favorite recipes error:', error);
            return [];
        }
    }

    // Delete recipe
    async deleteRecipe(recipeId: string): Promise<boolean> {
        try {
            const result = await apiClient.delete(`/api/recipes/${recipeId}`);
            return result.status === 200;
        } catch (error) {
            console.error('Delete recipe error:', error);
            return false;
        }
    }

    // Remove from favorites
    async removeFavorite(recipeId: string): Promise<boolean> {
        try {
            const result = await apiClient.delete(`/api/favorites/${recipeId}`);
            return result.status === 200;
        } catch (error) {
            console.error('Remove favorite error:', error);
            return false;
        }
    }

    // Helper: Map recipe from API
    private mapRecipeFromApi(recipe: any): Recipe {
        return {
            id: recipe.id,
            title: recipe.title || 'Không có tiêu đề',
            description: recipe.description || '',
            difficulty: recipe.difficulty || 'EASY',
            cookingTime: recipe.cookingTime || 0,
            servingSize: recipe.servingSize || 0,
            status: recipe.status || 'DRAFT',
            thumbnailUrl: recipe.thumbnailUrl || null,
            favoriteCount: recipe.favoriteCount ?? recipe.likesCount ?? 0,
            averageRating: recipe.averageRating || 0,
            ratingCount: recipe.ratingCount || 0,
            commentsCount: recipe.commentsCount ?? recipe.commentCount ?? 0,
            createdAt: recipe.createdAt,
            updatedAt: recipe.updatedAt,
            isFavorited: recipe.isFavorited ?? false,
            authorName: recipe.authorName || '',
            countryName: recipe.countryName || '',
            tags: recipe.tags || []
        };
    }

    // Utility: Format user level
    formatLevel(level: string): { text: string; class: string } {
        const levels: Record<string, { text: string; class: string }> = {
            'NEW': { text: 'Mới', class: 'levelNew' },
            'VERIFIED': { text: 'Đã xác minh', class: 'levelVerified' },
            'TRUSTED': { text: 'Tin cậy', class: 'levelTrusted' }
        };
        return levels[level] || levels['NEW'];
    }

    // Utility: Format number
    formatNumber(num: number): string {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'k';
        }
        return num.toString();
    }

    // Utility: Get status class
    getStatusClass(status: string): string {
        const classes: Record<string, string> = {
            'APPROVED': 'status-approved',
            'PENDING': 'status-pending',
            'REJECTED': 'status-rejected',
            'DRAFT': 'status-draft',
            'HIDDEN': 'status-hidden'
        };
        return classes[status] || 'status-draft';
    }

    // Utility: Get status text
    getStatusText(status: string): string {
        const texts: Record<string, string> = {
            'APPROVED': 'Đã duyệt',
            'PENDING': 'Chờ duyệt',
            'REJECTED': 'Bị từ chối',
            'DRAFT': 'Bản nháp',
            'HIDDEN': 'Đã ẩn'
        };
        return texts[status] || 'Bản nháp';
    }

    // Utility: Get difficulty text
    getDifficultyText(difficulty: string): string {
        const texts: Record<string, string> = {
            'EASY': 'Dễ',
            'MEDIUM': 'Trung bình',
            'HARD': 'Khó'
        };
        return texts[difficulty] || '';
    }

    // Utility: Get initials from name
    getInitials(name: string): string {
        return name
            .split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    }

    // Utility: Build avatar URL
    buildAvatarUrl(avatarUrl: string | undefined): string {
        if (!avatarUrl) return '';

        if (avatarUrl.startsWith('http')) {
            return avatarUrl;
        }

        // Add API base URL for relative paths
        const baseUrl = apiClient['baseURL'] || '';
        return `${baseUrl}${avatarUrl}`;
    }
    async getMyActivities(params?: {
        page?: number;
        pageSize?: number;
        targetType?: string;
        fromDate?: string;
        toDate?: string;
    }): Promise<UserActivitiesResponse> {
        try {
            const searchParams = new URLSearchParams({
                page: String(params?.page || 1),
                pageSize: String(params?.pageSize || 20)
            });

            if (params?.targetType) {
                searchParams.append('targetType', params.targetType);
            }
            if (params?.fromDate) {
                searchParams.append('fromDate', params.fromDate);
            }
            if (params?.toDate) {
                searchParams.append('toDate', params.toDate);
            }

            const result = await apiClient.get<any>(`/api/activities/me?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                return {
                    activities: result.data.activities || [],
                    totalCount: result.data.totalCount || 0,
                    page: result.data.page || 1,
                    pageSize: result.data.pageSize || 20,
                    totalPages: result.data.totalPages || 1
                };
            }

            return {
                activities: [],
                totalCount: 0,
                page: 1,
                pageSize: 20,
                totalPages: 1
            };
        } catch (error) {
            console.error('Get activities error:', error);
            return {
                activities: [],
                totalCount: 0,
                page: 1,
                pageSize: 20,
                totalPages: 1
            };
        }
    }
    // Get user activity logs (checkpoint)
    // Get user activity logs (checkpoint)
    async getUserActivityLogs(userId: number, params?: {
        activityType?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        pageSize?: number;
    }): Promise<{ logs: UserActivityLog[], total: number }> {
        try {
            const searchParams = new URLSearchParams({
                page: String(params?.page || 1),
                pageSize: String(params?.pageSize || 20)
            });
            if (params?.activityType) searchParams.append('activityType', params.activityType);
            if (params?.startDate) searchParams.append('startDate', params.startDate);
            if (params?.endDate) searchParams.append('endDate', params.endDate);

            const result = await apiClient.get<any>(`/api/users/${userId}/activity-logs?${searchParams.toString()}`);

            if (result.status === 200 && result.data) {
                // API trả về: result.data = { data: [...], total: 32, page: 1, pageSize: 20 }
                const apiData = result.data;

                return {
                    logs: Array.isArray(apiData.data) ? apiData.data : [],
                    total: apiData.total || 0
                };
            }

            return { logs: [], total: 0 };
        } catch (error) {
            return { logs: [], total: 0 };
        }
    }
}

export const profileService = new ProfileService();