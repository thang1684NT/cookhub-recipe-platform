import { apiClient } from './apiClient';
import type { CommunityUser, CommunityUserResponse } from '../types/community.types';

export interface CommunityQuery {
    search?: string;
    level?: string;
    page?: number;
    pageSize?: number;
}

const buildQuery = (query: CommunityQuery) => {
    const params = new URLSearchParams();
    if (query.search) params.append('search', query.search.trim());
    if (query.level) params.append('level', query.level);
    params.append('page', String(query.page ?? 1));
    params.append('pageSize', String(query.pageSize ?? 100));
    return params.toString();
};

const extractUsers = (data: CommunityUserResponse | CommunityUser[] | undefined): CommunityUser[] => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.data)) return data.data;
    return [];
};

export const fetchCommunityUsers = async (query: CommunityQuery = {}): Promise<CommunityUser[]> => {
    const queryString = buildQuery(query);
    const response = await apiClient.get<CommunityUserResponse | CommunityUser[]>(`/api/users?${queryString}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải danh sách thành viên.');
    }
    return extractUsers(response.data);
};

export const fetchFollowingUsers = async (): Promise<number[]> => {
    const response = await apiClient.get<CommunityUser[]>(`/api/follows/following?pageSize=1000`);
    if (response.status !== 200 || !response.data) {
        return [];
    }
    return response.data.map(user => user.id);
};
