import { apiClient } from './apiClient';

const API_ENDPOINT = '/api/reports';

export const reportContent = async (reportData: { entityType: string; entityId: number; reason: string }) => {
  try {
    const response = await apiClient.post(API_ENDPOINT, reportData);

    if (response.status !== 200) {
      if (response.status === 401) {
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      }
      throw new Error(response.message || 'Không thể gửi báo cáo.');
    }

    return response.data;
  } catch (error: any) {
    // Pass through error messages thrown by apiClient
    throw new Error(error.message || 'Không thể gửi báo cáo. Vui lòng thử lại.');
  }
};
