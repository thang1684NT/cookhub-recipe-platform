import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../contexts/NotificationContext';
import { fetchNotifications, fetchModeratorNotifications, markNotificationRead, markAllNotificationsRead, deleteReadNotifications, deleteAllNotifications } from '../services/notificationService';
import { apiClient } from '../services/apiClient';
import type { NotificationItem } from '../types/notification.types';
import styles from '../styles/NotificationDropdown.module.scss';

interface NotificationDropdownProps {
    isOpen: boolean;
    onClose: () => void;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ isOpen, onClose }) => {
    const { refreshUnreadCount } = useNotifications();
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    // Load notifications when dropdown opens
    useEffect(() => {
        if (isOpen) {
            loadNotifications();
        }
    }, [isOpen]);

    const loadNotifications = async () => {
        try {
            setLoading(true);
            const userRole = apiClient.decodeTokenRole();
            let data: NotificationItem[];

            if (userRole === 2 || userRole === 3) {
                // Moderator/Admin - fetch both moderator and regular notifications
                const moderatorResponse = await fetchModeratorNotifications({ pageSize: 10 });
                const regularResponse = await fetchNotifications();
                data = [...(moderatorResponse.data || []), ...(regularResponse || [])];
                // Sort by createdAt descending
                data.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
            } else {
                // Regular user - fetch regular notifications
                data = await fetchNotifications();
            }

            setNotifications(data);
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleNotificationClick = async (notification: NotificationItem) => {
        // Check if user is moderator/admin and notification is moderator type
        const userRole = apiClient.decodeTokenRole();
        const isModeratorNotification = notification.type === 'RECIPE_PENDING' ||
                                       notification.type === 'REPORT_RECIPE' ||
                                       notification.type === 'REPORT_COMMENT' ||
                                       notification.type === 'REPORT_USER';

        if (userRole === 2 || userRole === 3) {
            // Moderator/Admin user - navigate to moderator notifications page
            navigate('/moderator/notifications');
            onClose();
            return;
        }

        // Regular user - mark as read if unread
        if (!notification.isRead) {
            try {
                await markNotificationRead(notification.id);
                setNotifications(prev => prev.map(n =>
                    n.id === notification.id ? { ...n, isRead: true } : n
                ));
                refreshUnreadCount();
            } catch (error) {
                console.error('Error marking notification as read:', error);
            }
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await markAllNotificationsRead();
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            refreshUnreadCount();
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    };

    const handleDeleteRead = async () => {
        try {
            await deleteReadNotifications();
            setNotifications(prev => prev.filter(n => !n.isRead));
        } catch (error) {
            console.error('Error deleting read notifications:', error);
        }
    };

    const handleDeleteAll = async () => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa tất cả thông báo?')) {
            return;
        }
        try {
            await deleteAllNotifications();
            setNotifications([]);
            refreshUnreadCount();
        } catch (error) {
            console.error('Error deleting all notifications:', error);
        }
    };

    const getNotificationIcon = (type?: string) => {
        switch (type) {
            case 'like':
                return 'fa-heart';
            case 'comment':
                return 'fa-comment';
            case 'follow':
                return 'fa-user-plus';
            case 'recipe':
                return 'fa-utensils';
            case 'RECIPE_PENDING':
                return 'fa-file-circle-question';
            case 'REPORT_RECIPE':
            case 'REPORT_COMMENT':
            case 'REPORT_USER':
                return 'fa-flag';
            case 'system':
                return 'fa-bell';
            default:
                return 'fa-bell';
        }
    };

    const formatTime = (dateString: string | undefined) => {
        if (!dateString) return 'Unknown time';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        if (diffHours < 24) return `${diffHours} giờ trước`;
        if (diffDays < 7) return `${diffDays} ngày trước`;
        return date.toLocaleDateString('vi-VN');
    };

    if (!isOpen) return null;

    return (
        <div className={styles.notificationDropdown} ref={dropdownRef}>
            <div className={styles.dropdownHeader}>
                <h3>Thông báo</h3>
                <div className={styles.headerActions}>
                    {notifications.some(n => !n.isRead) && (
                        <button 
                            className={styles.markAllReadBtn}
                            onClick={handleMarkAllAsRead}
                        >
                            Đánh dấu đã đọc
                        </button>
                    )}
                    {notifications.length > 0 && (
                        <button 
                            className={styles.deleteAllBtn}
                            onClick={handleDeleteAll}
                            title="Xóa tất cả thông báo"
                        >
                            <i className="fa-solid fa-trash"></i>
                        </button>
                    )}
                    <button className={styles.closeBtn} onClick={onClose}>
                        <i className="fa-solid fa-times"></i>
                    </button>
                </div>
            </div>

            <div className={styles.dropdownContent}>
                {loading ? (
                    <div className={styles.loading}>
                        <i className="fa-solid fa-spinner-third fa-spin"></i>
                        Đang tải thông báo...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className={styles.empty}>
                        <i className="fa-solid fa-bell-slash"></i>
                        <p>Bạn chưa có thông báo nào</p>
                    </div>
                ) : (
                    <>
                        <div className={styles.notificationList}>
                            {notifications.map(notification => (
                                <div
                                    key={notification.id}
                                    className={`${styles.notificationItem} ${!notification.isRead ? styles.unread : ''}`}
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div className={styles.notificationIcon}>
                                        <i className={`fa-solid ${getNotificationIcon(notification.type)}`}></i>
                                    </div>
                                    <div className={styles.notificationContent}>
                                        <p className={styles.notificationMessage}>
                                            {notification.message}
                                        </p>
                                        <span className={styles.notificationTime}>
                                            {formatTime(notification.createdAt)}
                                        </span>
                                    </div>
                                    {!notification.isRead && (
                                        <div className={styles.unreadDot}></div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {notifications.some(n => n.isRead) && (
                            <div className={styles.dropdownFooter}>
                                <button 
                                    className={styles.deleteReadBtn}
                                    onClick={handleDeleteRead}
                                >
                                    <i className="fa-solid fa-trash"></i>
                                    Xóa thông báo đã đọc
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default NotificationDropdown;
