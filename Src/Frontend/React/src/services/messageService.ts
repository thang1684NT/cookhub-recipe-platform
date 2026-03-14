import { apiClient } from './apiClient';
import type {
    ConversationDetail,
    ConversationListItem,
    MessageItem,
    SendMessageInput
} from '../types/messaging.types';

const BASE_URL = '/api/message';

export const fetchConversations = async (): Promise<ConversationListItem[]> => {
    const response = await apiClient.get<ConversationListItem[]>(`${BASE_URL}/conversations`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách hội thoại.');
    }
    return response.data;
};

export const fetchConversationDetail = async (conversationId: number): Promise<ConversationDetail> => {
    const response = await apiClient.get<ConversationDetail>(`${BASE_URL}/conversations/${conversationId}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải chi tiết hội thoại.');
    }
    return response.data;
};

export const fetchConversationMessages = async (conversationId: number): Promise<MessageItem[]> => {
    const response = await apiClient.get<MessageItem[]>(`${BASE_URL}/conversations/${conversationId}/messages`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải tin nhắn.');
    }
    return response.data;
};

export const sendMessage = async (payload: SendMessageInput): Promise<MessageItem> => {
    const response = await apiClient.post<MessageItem>(`${BASE_URL}/send`, payload);
    if ((response.status !== 200 && response.status !== 201) || !response.data) {
        throw new Error(response.message || 'Không thể gửi tin nhắn.');
    }
    return response.data;
};

export const markConversationRead = async (conversationId: number): Promise<void> => {
    const response = await apiClient.post(`${BASE_URL}/conversations/${conversationId}/read`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể đánh dấu đã đọc.');
    }
};
