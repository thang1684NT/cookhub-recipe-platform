// src/contexts/AdminAlertContext.tsx
import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { apiClient } from '../services/apiClient';

interface AdminAlert {
  type: 'warning' | 'danger';
  title: string;
  message: string;
  count: number;
}

interface AdminAlertContextType {
  alerts: AdminAlert[];
  totalCount: number;
  isLoading: boolean;
  refresh: () => Promise<void>;
  markAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const AdminAlertContext = createContext<AdminAlertContextType | undefined>(undefined);

export const AdminAlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      setIsLoading(true);

      const [alertsRes, countRes] = await Promise.all([
        apiClient.get('/api/notifications/admin/alerts'),
        apiClient.get('/api/notifications/admin/alerts/count')
      ]);
console.log('Fetched admin alerts:', alertsRes.data, 'Count:', countRes.data);

      const rawAlerts = alertsRes.data?.data || alertsRes.data || [];
      const alertList = Array.isArray(rawAlerts) ? rawAlerts : [];

      const formatted: AdminAlert[] = alertList.map((item: any) => ({
        type: item.type === 'danger' ? 'danger' : 'warning',
        title: item.title || 'Thông báo hệ thống',
        message: item.message || '',
        count: Number(item.count) || 1
      }));

      const count = countRes.data?.data ?? countRes.data ?? 0;

      setAlerts(formatted);
      setTotalCount(Number(count));
    } catch (error) {
      console.warn('Lỗi tải admin alerts:', error);
      setAlerts([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async () => {
    try {
      setIsLoading(true);
      await apiClient.post('/api/notifications/admin/alerts/mark-as-read', {});
      await fetchAlerts();
    } catch (err) {
      console.error('Lỗi đánh dấu đã đọc:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const clearAll = async () => {
    try {
      setIsLoading(true);
      await apiClient.delete('/api/notifications/admin/alerts/clear');
      await fetchAlerts();
    } catch (err) {
      console.error('Lỗi xóa admin alerts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // CHỈ CÓ 1 useEffect DUY NHẤT – SIÊU MƯỢT, KHÔNG GIẬT
  useEffect(() => {
    // Lần đầu vào trang: load full
    fetchAlerts();

    // Poll count mỗi 2 giây (rất nhẹ)
    const interval = setInterval(async () => {
      try {
        const res = await apiClient.get('/api/notifications/admin/alerts/count');
        const newCount = Number(res.data?.data ?? res.data ?? 0);

        if (newCount !== totalCount) {
          setTotalCount(newCount);

          // Kiểm tra dropdown có đang mở không → nếu mở thì KHÔNG reload list (tránh giật)
          const dropdown = document.querySelector('.adminAlertDropdown'); // class thật trong HTML
          if (!dropdown || getComputedStyle(dropdown).display === 'none') {
            await fetchAlerts(); // chỉ reload danh sách khi dropdown đóng
          }
        }
      } catch {
        // im lặng nếu lỗi
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [totalCount]); // dependency để tránh stale closure không xảy ra

  return (
    <AdminAlertContext.Provider
      value={{
        alerts,
        totalCount,
        isLoading,
        refresh: fetchAlerts,
        markAsRead,
        clearAll
      }}
    >
      {children}
    </AdminAlertContext.Provider>
  );
};

export const useAdminAlerts = () => {
  const context = useContext(AdminAlertContext);
  if (!context) {
    throw new Error('useAdminAlerts must be used within AdminAlertProvider');
  }
  return context;
};