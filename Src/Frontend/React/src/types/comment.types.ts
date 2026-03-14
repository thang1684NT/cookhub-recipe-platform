export interface CommentResponse {
    id: number;
    recipeId: number;
    userId: number;
    username?: string | null;
    avatarUrl?: string | null;
    parentId?: number | null;
    content: string;
    createdAt: string;
    updatedAt?: string | null;
}

export interface CommentTree extends CommentResponse {
    replies?: CommentTree[];
}

export interface CreateCommentInput {
    recipeId: number;
    parentId?: number | null;
    content: string;
}
