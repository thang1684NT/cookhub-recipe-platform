// src/components/profile/ActivityTab.tsx

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileService, type UserActivity } from '../../services/profile/ProfileService';
import styles from '../../styles/profile/ActivityTab.module.scss';

interface ActivityTabProps {
    userId?: number;
}

export default function ActivityTab({ userId }: ActivityTabProps) {
    const navigate = useNavigate();
    const [activities, setActivities] = useState<UserActivity[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({
        targetType: '',
        fromDate: '',
        toDate: ''
    });

    const pageSize = 20;

    useEffect(() => {
        loadActivities();
    }, [currentPage, filters]);

    const loadActivities = async () => {
        setIsLoading(true);
        try {
            const result = await profileService.getMyActivities({
                page: currentPage,
                pageSize,
                targetType: filters.targetType || undefined,
                fromDate: filters.fromDate || undefined,
                toDate: filters.toDate || undefined
            });

            setActivities(result.activities);
            setTotalPages(result.totalPages);
            setTotalCount(result.totalCount);
        } catch (error) {
            console.error('Failed to load activities:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setFilters({
            targetType: '',
            fromDate: '',
            toDate: ''
        });
        setCurrentPage(1);
    };

    // Hàm xử lý navigation dựa trên targetType
    const getActivityLink = (activity: UserActivity): string | null => {
        const { targetType, targetId, recipeId } = activity;

        switch (targetType) {
            case 'RECIPE':
                return `/recipes/${targetId}`;

            case 'USER':
                return `/profile?id=${targetId}`;

            case 'RATING':

                return `/recipes/${targetId}`;

            case 'COMMENT':

                if (recipeId) {
                    return `/recipes/${recipeId}?commentId=${targetId}`;
                }
                return null;

            default:
                return null;
        }
    };

    // Hàm xử lý click vào activity item
    const handleActivityClick = (activity: UserActivity) => {
        const link = getActivityLink(activity);
        if (link) {
            navigate(link);
        } else {
            console.log('Cannot navigate for this activity type:', activity.targetType);
        }
    };

    // Kiểm tra xem activity có thể click được không
    const isActivityClickable = (activity: UserActivity): boolean => {
        return getActivityLink(activity) !== null;
    };

    const getActivityIcon = (type: string) => {
        const icons: Record<string, string> = {
            'RECIPE_CREATED': 'fa-plus-circle',
            'RECIPE_UPDATED': 'fa-edit',
            'RECIPE_DELETED': 'fa-trash',
            'RECIPE_FAVORITED': 'fa-heart',
            'RECIPE_UNFAVORITED': 'fa-heart-broken',
            'RECIPE_APPROVED': 'fa-check-circle',
            'RECIPE_REJECTED': 'fa-times-circle',
            'FOLLOWED_USER': 'fa-user-plus',
            'UNFOLLOWED_USER': 'fa-user-minus',
            'COMMENT_ADDED': 'fa-comment',
            'COMMENT_DELETED': 'fa-comment-slash',
            'RATING_GIVEN': 'fa-star',
            'RATING_UPDATED': 'fa-star-half-alt'
        };
        return icons[type] || 'fa-bell';
    };

    const getActivityColor = (type: string) => {
        const colors: Record<string, string> = {
            'RECIPE_CREATED': '#10b981',
            'RECIPE_UPDATED': '#8b5cf6',
            'RECIPE_DELETED': '#ef4444',
            'RECIPE_FAVORITED': '#f43f5e',
            'RECIPE_UNFAVORITED': '#94a3b8',
            'RECIPE_APPROVED': '#22c55e',
            'RECIPE_REJECTED': '#dc2626',
            'FOLLOWED_USER': '#ec4899',
            'UNFOLLOWED_USER': '#9ca3af',
            'COMMENT_ADDED': '#3b82f6',
            'COMMENT_DELETED': '#64748b',
            'RATING_GIVEN': '#fbbf24',
            'RATING_UPDATED': '#f59e0b'
        };
        return colors[type] || '#6b7280';
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;

        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const renderPagination = () => {
        const pages = [];
        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);

        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <button
                    key={i}
                    className={`${styles.pageButton} ${i === currentPage ? styles.active : ''}`}
                    onClick={() => setCurrentPage(i)}
                >
                    {i}
                </button>
            );
        }

        return (
            <div className={styles.pagination}>
                <button
                    className={styles.pageButton}
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                >
                    <i className="fa-solid fa-chevron-left"></i>
                </button>

                {startPage > 1 && (
                    <>
                        <button className={styles.pageButton} onClick={() => setCurrentPage(1)}>
                            1
                        </button>
                        {startPage > 2 && <span className={styles.dots}>...</span>}
                    </>
                )}

                {pages}

                {endPage < totalPages && (
                    <>
                        {endPage < totalPages - 1 && <span className={styles.dots}>...</span>}
                        <button className={styles.pageButton} onClick={() => setCurrentPage(totalPages)}>
                            {totalPages}
                        </button>
                    </>
                )}

                <button
                    className={styles.pageButton}
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                >
                    <i className="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        );
    };

    return (
        <div className={styles.activityContainer}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <h2>Hoạt động gần đây</h2>
                    <span className={styles.count}>({totalCount} hoạt động)</span>
                </div>
            </div>

            {/* Filters */}
            <div className={styles.filters}>
                <div className={styles.filterGroup}>
                    <label>Loại đối tượng:</label>
                    <select
                        value={filters.targetType}
                        onChange={(e) => handleFilterChange('targetType', e.target.value)}
                        className={styles.filterSelect}
                    >
                        <option value="">Tất cả</option>
                        <option value="RECIPE">Công thức</option>
                        <option value="USER">Người dùng</option>
                        <option value="COMMENT">Bình luận</option>
                        <option value="RATING">Đánh giá</option>
                    </select>
                </div>

                <div className={styles.filterGroup}>
                    <label>Từ ngày:</label>
                    <input
                        type="date"
                        value={filters.fromDate}
                        onChange={(e) => handleFilterChange('fromDate', e.target.value)}
                        className={styles.filterInput}
                    />
                </div>

                <div className={styles.filterGroup}>
                    <label>Đến ngày:</label>
                    <input
                        type="date"
                        value={filters.toDate}
                        onChange={(e) => handleFilterChange('toDate', e.target.value)}
                        className={styles.filterInput}
                    />
                </div>

                {(filters.targetType || filters.fromDate || filters.toDate) && (
                    <button className={styles.clearButton} onClick={handleClearFilters}>
                        <i className="fa-solid fa-times"></i>
                        Xóa bộ lọc
                    </button>
                )}
            </div>

            {/* Activity List */}
            {isLoading ? (
                <div className={styles.loading}>
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    <span>Đang tải...</span>
                </div>
            ) : activities.length === 0 ? (
                <div className={styles.empty}>
                    <i className="fa-solid fa-clock-rotate-left"></i>
                    <p>Chưa có hoạt động nào</p>
                </div>
            ) : (
                <>
                    <div className={styles.activityList}>
                        {activities.map((activity) => {
                            const isClickable = isActivityClickable(activity);

                            return (
                                <div
                                    key={activity.id}
                                    className={`${styles.activityItem} ${isClickable ? styles.clickable : ''}`}
                                    onClick={() => isClickable && handleActivityClick(activity)}
                                >
                                    <div
                                        className={styles.activityIcon}
                                        style={{ backgroundColor: getActivityColor(activity.activityType) }}
                                    >
                                        <i className={`fa-solid ${getActivityIcon(activity.activityType)}`}></i>
                                    </div>
                                    <div className={styles.activityContent}>
                                        <p className={styles.activityDescription}>{activity.description}</p>
                                        <span className={styles.activityTime}>{formatDate(activity.createdAt)}</span>
                                    </div>
                                    {isClickable && (
                                        <div className={styles.activityArrow}>
                                            <i className="fa-solid fa-arrow-right"></i>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {totalPages > 1 && (
                        <div className={styles.paginationWrapper}>
                            {renderPagination()}
                            <div className={styles.pageInfo}>
                                Trang {currentPage} / {totalPages}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}