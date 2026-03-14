import { apiClient } from './apiClient';
import type { NotificationItem, PagedResponse } from '../types/notification.types';

export interface NotificationQuery {
    page?: number;
    pageSize?: number;
}

const buildQueryString = (query: NotificationQuery) => {
    const params = new URLSearchParams();
    params.append('page', String(query.page ?? 1));
    params.append('pageSize', String(query.pageSize ?? 20));
    return params.toString();
};

export const fetchNotifications = async (query: NotificationQuery = {}): Promise<NotificationItem[]> => {
    const queryString = buildQueryString(query);
    const response = await apiClient.get<NotificationItem[]>(`/api/notifications?${queryString}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải thông báo.');
    }
    return response.data;
};

export const getUnreadNotificationCount = async (): Promise<number> => {
    const response = await apiClient.get<number>('/api/notifications/unread-count');
    if (response.status !== 200) {
        return 0;
    }
    return response.data ?? 0;
};

export const markNotificationRead = async (id: number): Promise<void> => {
    const response = await apiClient.put(`/api/notifications/${id}/mark-read`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể đánh dấu thông báo.');
    }
};

export const markAllNotificationsRead = async (): Promise<void> => {
    const response = await apiClient.put('/api/notifications/mark-all-read', {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể đánh dấu tất cả thông báo.');
    }
};

export const deleteReadNotifications = async (): Promise<void> => {
    const response = await apiClient.delete('/api/notifications/read');
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa thông báo đã đọc.');
    }
};

export const deleteAllNotifications = async (): Promise<void> => {
    const response = await apiClient.delete('/api/notifications/all');
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa tất cả thông báo.');
    }
};

export const fetchModeratorNotifications = async (query: NotificationQuery = {}): Promise<PagedResponse<NotificationItem>> => {
    const queryString = buildQueryString(query);
    const response = await apiClient.get<PagedResponse<NotificationItem>>(`/api/notifications/moderator?${queryString}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải thông báo của moderator.');
    }
    return response.data ?? { data: [], page: 1, pageSize: 10, total: 0, totalPages: 0 };
};
