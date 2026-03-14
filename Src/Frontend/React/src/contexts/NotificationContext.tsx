import { createContext, useContext, useEffect, useState } from 'react';
import { getUnreadNotificationCount } from '../services/notificationService';
import { apiClient } from '../services/apiClient';

interface NotificationContextValue {
    unreadCount: number;
    refreshUnreadCount: () => Promise<void>;
    setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [unreadCount, setUnreadCount] = useState(0);

    const refreshUnreadCount = async () => {
        try {
            if (!apiClient.isAuthenticated()) {
                setUnreadCount(0);
                return;
            }
            const count = await getUnreadNotificationCount();
            setUnreadCount(count);
        } catch (error) {
            console.warn('Failed to load unread notification count:', error);
        }
    };

    useEffect(() => {
        refreshUnreadCount();

        const interval = setInterval(() => {
            refreshUnreadCount();
        }, 30000);

        return () => clearInterval(interval);
    }, []);

    return (
        <NotificationContext.Provider value={{ unreadCount, refreshUnreadCount, setUnreadCount }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};
