import { apiClient } from './apiClient';

export interface UserReportHistory {
    id: number;
    targetType: string;
    targetId: number;
    targetTitle?: string | null;
    targetUsername?: string | null;
    recipeId?: number | null;
    reason: string;
    status: string;
    createdAt: string;
    handledAt?: string | null;
    handledByUsername?: string | null;
    handledReason?: string | null;
}

export interface PagedUserReportHistoryResponse {
    reports: UserReportHistory[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

const parsePagedResponse = (response: any): PagedUserReportHistoryResponse => {
    const data = response?.data ?? response;
    return {
        reports: data?.reports ?? [],
        totalCount: data?.totalCount ?? 0,
        page: data?.page ?? 1,
        pageSize: data?.pageSize ?? 10,
        totalPages: data?.totalPages ?? 1
    };
};

const buildSearchParams = (params: Record<string, string | number | undefined | null>) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.append(key, String(value));
        }
    });
    return searchParams;
};

async function getMyReports(options: {
    page?: number;
    pageSize?: number;
    status?: string;
    targetType?: string;
} = {}): Promise<PagedUserReportHistoryResponse> {
    const searchParams = buildSearchParams({
        page: options.page ?? 1,
        pageSize: options.pageSize ?? 10,
        status: options.status?.toUpperCase(),
        type: options.targetType?.toUpperCase()
    });

    const response = await apiClient.get(`/api/user-reports/my-reports?${searchParams.toString()}`);

    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải lịch sử báo cáo.');
    }

    return parsePagedResponse(response.data);
}

async function getReportsAgainstMe(options: {
    page?: number;
    pageSize?: number;
    status?: string;
    targetType?: string;
} = {}): Promise<PagedUserReportHistoryResponse> {
    const searchParams = buildSearchParams({
        page: options.page ?? 1,
        pageSize: options.pageSize ?? 10,
        status: (options.status ?? 'RESOLVED').toUpperCase(),
        type: options.targetType?.toUpperCase()
    });

    const response = await apiClient.get(`/api/user-reports/against-me?${searchParams.toString()}`);

    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải danh sách vi phạm.');
    }

    return parsePagedResponse(response.data);
}

async function getReportDetail(reportId: number): Promise<UserReportHistory> {
    const response = await apiClient.get(`/api/user-reports/${reportId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể tải chi tiết báo cáo.');
    }
    const data = response.data?.data ?? response.data;
    return data as UserReportHistory;
}

async function deleteReport(reportId: number): Promise<void> {
    const response = await apiClient.delete(`/api/user-reports/${reportId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa báo cáo.');
    }
}

export const userReportHistoryService = {
    getMyReports,
    getReportsAgainstMe,
    getReportDetail,
    deleteReport
};
