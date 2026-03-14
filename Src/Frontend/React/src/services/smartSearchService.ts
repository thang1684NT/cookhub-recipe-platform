import { apiClient } from './apiClient';

export interface SmartSearchResult {
    recipes: any[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
}

export const smartSearchService = {
    search: async (query: string): Promise<SmartSearchResult> => {
        const response = await apiClient.get<SmartSearchResult>(`/api/search/smart-search?query=${encodeURIComponent(query)}`);
        return response.data!;
    }
};
