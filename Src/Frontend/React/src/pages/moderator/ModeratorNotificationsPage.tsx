import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchModeratorNotifications, markNotificationRead } from '../../services/notificationService';
import { apiClient } from '../../services/apiClient';
import type { NotificationItem, PagedResponse } from '../../types/notification.types';
import styles from '../../styles/ModeratorNotificationsPage.module.scss';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';

// Helper function to parse message and create a link
const parseNotificationMessage = (notification: NotificationItem, navigate: Function) => {
    const { message, type } = notification;

    const recipeIdMatch = message.match(/recipe with ID (\d+)/);
    if (recipeIdMatch && (type === 'RECIPE_PENDING' || type === 'REPORT_RECIPE')) {
        const recipeId = recipeIdMatch[1];
        const parts = message.split(`recipe with ID ${recipeId}`);
        return (
            <>
                {parts[0]}
                <a onClick={() => navigate(`/moderator/recipes/${recipeId}`)}>recipe with ID {recipeId}</a>
                {parts[1]}
            </>
        );
    }

    const reportIdMatch = message.match(/report with ID (\d+)/);
    if (reportIdMatch && (type === 'REPORT_COMMENT' || type === 'REPORT_USER')) {
        const reportId = reportIdMatch[1];
        const parts = message.split(`report with ID ${reportId}`);
        return (
            <>
                {parts[0]}
                <a onClick={() => navigate(`/moderator/reports/details/${reportId}`)}>report with ID {reportId}</a>
                {parts[1]}
            </>
        );
    }

    return message;
};


const ModeratorNotificationsPage = () => {
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const navigate = useNavigate();

    useEffect(() => {
        const loadNotifications = async () => {
            setIsLoading(true);

            // Check if user has moderator or admin role
            const userRole = apiClient.decodeTokenRole();
            if (userRole !== 2 && userRole !== 3) {
                setError('Bạn không có quyền truy cập trang này. Chỉ dành cho Moderator hoặc Admin.');
                setIsLoading(false);
                return;
            }

            try {
                const data = await fetchModeratorNotifications({ page: currentPage, pageSize: 10 });
                setNotifications(data.data || []);
                setTotalPages(data.totalPages || 1);
            } catch (err) {
                setError('Không thể tải danh sách thông báo. Vui lòng thử lại sau.');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        loadNotifications();
    }, [currentPage]);

    const handleNotificationClick = async (notification: NotificationItem) => {
        if (!notification.isRead) {
            try {
                await markNotificationRead(notification.id);
                setNotifications(prev =>
                    prev.map(n => (n.id === notification.id ? { ...n, isRead: true } : n))
                );
            } catch (err) {
                console.error('Failed to mark notification as read:', err);
            }
        }
        // The navigation is handled by the link inside the message now
    };

    const getIconForType = (type?: string) => {
        switch (type) {
            case 'RECIPE_PENDING':
                return 'fa-solid fa-file-circle-question';
            case 'REPORT_RECIPE':
            case 'REPORT_COMMENT':
            case 'REPORT_USER':
                return 'fa-solid fa-flag';
            default:
                return 'fa-solid fa-bell';
        }
    };

    if (isLoading) {
        return <div className={styles.loading}>Đang tải thông báo...</div>;
    }

    if (error) {
        return <div className={styles.error}>{error}</div>;
    }

    return (
        <div className={styles.notificationsPage}>
            <h1>Thông báo</h1>
            {notifications.length > 0 ? (
                <ul className={styles.notificationList}>
                    {notifications.map(notification => (
                        <li
                            key={notification.id}
                            className={`${styles.notificationItem} ${notification.isRead ? '' : styles.unread}`}
                            onClick={() => handleNotificationClick(notification)}
                        >
                            <div className={styles.iconWrapper}>
                                <i className={getIconForType(notification.type)}></i>
                            </div>
                            <div className={styles.content}>
                                <div className={styles.message}>
                                    {parseNotificationMessage(notification, navigate)}
                                </div>
                                <div className={styles.time}>
                                    {notification.createdAt &&
                                        formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true, locale: vi })}
                                </div>
                            </div>
                            {!notification.isRead && <div className={styles.unreadDot}></div>}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className={styles.noNotifications}>Bạn không có thông báo nào.</p>
            )}
        </div>
    );
};

export default ModeratorNotificationsPage;
