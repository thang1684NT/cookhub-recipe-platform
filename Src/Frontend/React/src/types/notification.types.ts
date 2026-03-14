export type NotificationType =
    | 'FOLLOW'
    | 'RATING'
    | 'COMMENT'
    | 'COMMENT_REPLY'
    | 'RECIPE_LIKED'
    | 'RECIPE_APPROVED'
    | 'RECIPE_REJECTED'
    | 'REPORT_RESOLVED'
    | 'RECIPE_PENDING'
    | 'REPORT_COMMENT'
    | 'REPORT_RECIPE'
    | 'REPORT_USER';

export interface NotificationItem {
    id: number;
    userId: number;
    message: string;
    type?: NotificationType;
    isRead?: boolean;
    createdAt?: string;
    link?: string;
}

export interface PagedResponse<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
