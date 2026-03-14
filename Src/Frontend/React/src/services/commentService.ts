import { apiClient } from './apiClient';
import type { CommentResponse, CommentTree, CreateCommentInput } from '../types/comment.types';

export const getCommentTree = async (recipeId: number): Promise<CommentTree[]> => {
    const response = await apiClient.get<CommentTree[]>(`/api/comments/tree?recipeId=${recipeId}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải bình luận.');
    }
    return response.data;
};

export const getComments = async (recipeId: number, parentId?: number): Promise<CommentResponse[]> => {
    const params = new URLSearchParams({ recipeId: String(recipeId) });
    if (parentId !== undefined && parentId !== null) {
        params.append('parentId', String(parentId));
    }

    const response = await apiClient.get<CommentResponse[]>(`/api/comments?${params.toString()}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải bình luận.');
    }
    return response.data;
};

export const createComment = async (payload: CreateCommentInput): Promise<CommentResponse> => {
    const response = await apiClient.post<CommentResponse>('/api/comments', payload);
    if ((response.status !== 200 && response.status !== 201) || !response.data) {
        throw new Error(response.message || 'Không thể gửi bình luận.');
    }
    return response.data;
};

export const deleteComment = async (commentId: number): Promise<void> => {
    const response = await apiClient.delete(`/api/comments/${commentId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa bình luận.');
    }
};
