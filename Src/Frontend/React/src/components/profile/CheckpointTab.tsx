import React, { useState, useEffect } from 'react';
import { profileService, type UserActivityLog } from '../../services/profile/ProfileService';
import styles from '../../styles/profile/CheckpointTab.module.scss';

interface CheckpointTabProps {
    userId: number;
}

const CheckpointTab: React.FC<CheckpointTabProps> = ({ userId }) => {
    const [logs, setLogs] = useState<UserActivityLog[]>([]);
    const [filteredTotal, setFilteredTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [activityType, setActivityType] = useState<string>('');
    const [pointsFilter, setPointsFilter] = useState<string>('');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const shouldFetchAll = pointsFilter !== '';
            const fetchPageSize = shouldFetchAll ? 1000 : pageSize;
            const fetchPage = shouldFetchAll ? 1 : page;

            const result = await profileService.getUserActivityLogs(userId, {
                activityType: activityType || undefined,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                page: fetchPage,
                pageSize: fetchPageSize
            });

            let processedLogs = result.logs;
            let totalCount = result.total;

            if (pointsFilter === 'positive') {
                processedLogs = processedLogs.filter(log => log.pointsChanged > 0);
                totalCount = processedLogs.length;
            } else if (pointsFilter === 'negative') {
                processedLogs = processedLogs.filter(log => log.pointsChanged < 0);
                totalCount = processedLogs.length;
            }

            if (shouldFetchAll) {
                const startIndex = (page - 1) * pageSize;
                const endIndex = startIndex + pageSize;
                setLogs(processedLogs.slice(startIndex, endIndex));
                setFilteredTotal(totalCount);
            } else {
                setLogs(processedLogs);
                setFilteredTotal(totalCount);
            }

        } catch (error) {
            console.error('Error fetching activity logs:', error);
            setLogs([]);
            setFilteredTotal(0);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [userId, page, activityType, pointsFilter, startDate, endDate]);

    const getActivityTypeLabel = (type: string): string => {
        const labels: Record<string, string> = {
            'RECIPE_APPROVED': 'Công thức được duyệt',
            'RECIPE_REJECTED': 'Công thức bị từ chối',
            'FAVORITE_RECEIVED': 'Nhận lượt yêu thích',
            'FAVORITE_REMOVED': 'Bỏ yêu thích',
            'REPORT_VIOLATION': 'Vi phạm',
            'DAILY_LOGIN': 'Đăng nhập hàng ngày',
            'LOGIN_STREAK': 'Đăng nhập liên tục',
            'FOLLOW_RECEIVED': 'Được theo dõi',
            'FOLLOW_REMOVED': 'Bị bỏ theo dõi'
        };
        return labels[type] || type;
    };

    const formatDate = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleResetFilters = () => {
        setActivityType('');
        setPointsFilter('');
        setStartDate('');
        setEndDate('');
        setPage(1);
    };

    const totalPages = Math.ceil(filteredTotal / pageSize);

    return (
        <div className={styles.checkpointTab}>
            <div className={styles.filterSection}>
                <div className={styles.filterGroup}>
                    <label htmlFor="activityType">Loại hoạt động:</label>
                    <select
                        id="activityType"
                        value={activityType}
                        onChange={(e) => {
                            setActivityType(e.target.value);
                            setPage(1);
                        }}
                        className={styles.filterSelect}
                    >
                        <option value="">Tất cả</option>
                        <option value="RECIPE_APPROVED">Công thức được duyệt</option>
                        <option value="RECIPE_REJECTED">Công thức bị từ chối</option>
                        <option value="FAVORITE_RECEIVED">Nhận lượt yêu thích</option>
                        <option value="FAVORITE_REMOVED">Bỏ yêu thích</option>
                        <option value="REPORT_VIOLATION">Vi phạm</option>
                        <option value="DAILY_LOGIN">Đăng nhập hàng ngày</option>
                        <option value="LOGIN_STREAK">Đăng nhập liên tục</option>
                        <option value="FOLLOW_RECEIVED">Được theo dõi</option>
                        <option value="FOLLOW_REMOVED">Bị bỏ theo dõi</option>
                    </select>
                </div>

                <div className={styles.filterGroup}>
                    <label htmlFor="pointsFilter">Loại điểm:</label>
                    <select
                        id="pointsFilter"
                        value={pointsFilter}
                        onChange={(e) => {
                            setPointsFilter(e.target.value);
                            setPage(1);
                        }}
                        className={styles.filterSelect}
                    >
                        <option value="">Tất cả</option>
                        <option value="positive">Điểm cộng (+)</option>
                        <option value="negative">Điểm trừ (-)</option>
                    </select>
                </div>

                <div className={styles.filterGroup}>
                    <label htmlFor="startDate">Từ ngày:</label>
                    <input
                        type="date"
                        id="startDate"
                        value={startDate}
                        onChange={(e) => {
                            setStartDate(e.target.value);
                            setPage(1);
                        }}
                        className={styles.filterInput}
                    />
                </div>

                <div className={styles.filterGroup}>
                    <label htmlFor="endDate">Đến ngày:</label>
                    <input
                        type="date"
                        id="endDate"
                        value={endDate}
                        onChange={(e) => {
                            setEndDate(e.target.value);
                            setPage(1);
                        }}
                        className={styles.filterInput}
                    />
                </div>

                <button onClick={handleResetFilters} className={styles.resetButton}>
                    Đặt lại
                </button>
            </div>

            {loading && (
                <div className={styles.loading}>
                    <div className={styles.spinner}></div>
                    <p>Đang tải...</p>
                </div>
            )}

            {!loading && logs.length === 0 && (
                <div className={styles.emptyState}>
                    <p>Không có hoạt động nào</p>
                </div>
            )}

            {!loading && logs.length > 0 && (
                <>
                    <div className={styles.tableContainer}>
                        <table className={styles.activityTable}>
                            <thead>
                                <tr>
                                    <th style={{ width: '60px' }}>STT</th>
                                    <th>Thời gian</th>
                                    <th>Loại hoạt động</th>
                                    <th>Mô tả</th>
                                    <th>Điểm thay đổi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log, index) => (
                                    <tr key={log.id}>
                                        <td style={{ textAlign: 'center', fontWeight: '500' }}>
                                            {(page - 1) * pageSize + index + 1}
                                        </td>
                                        <td>{formatDate(log.createdAt)}</td>
                                        <td>
                                            <span className={styles.activityBadge}>
                                                {getActivityTypeLabel(log.activityType)}
                                            </span>
                                        </td>
                                        <td>{log.description || '-'}</td>
                                        <td>
                                            <span
                                                className={`${styles.points} ${log.pointsChanged > 0 ? styles.positive : styles.negative}`}
                                            >
                                                {log.pointsChanged > 0 ? '+' : ''}{log.pointsChanged}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className={styles.pagination}>
                            <button
                                onClick={() => setPage(page - 1)}
                                disabled={page === 1}
                                className={styles.pageButton}
                            >
                                ‹ Trước
                            </button>

                            <div className={styles.pageNumbers}>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                                    const showPage =
                                        pageNum === 1 ||
                                        pageNum === totalPages ||
                                        (pageNum >= page - 1 && pageNum <= page + 1);

                                    const showEllipsisBefore = pageNum === page - 2 && page > 3;
                                    const showEllipsisAfter = pageNum === page + 2 && page < totalPages - 2;

                                    if (showEllipsisBefore || showEllipsisAfter) {
                                        return <span key={pageNum} className={styles.ellipsis}>...</span>;
                                    }

                                    if (!showPage) return null;

                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setPage(pageNum)}
                                            className={`${styles.pageNumberButton} ${page === pageNum ? styles.active : ''}`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                onClick={() => setPage(page + 1)}
                                disabled={page === totalPages}
                                className={styles.pageButton}
                            >
                                Sau ›
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default CheckpointTab;