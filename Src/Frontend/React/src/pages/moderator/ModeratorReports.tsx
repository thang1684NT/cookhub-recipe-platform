/**
 * @file ModeratorReports.tsx
 * @description Page for moderators to manage reports.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getReports, startReviewReport, resolveReport, banUser } from '../../services/moderatorService';
import styles from '../../styles/ModeratorReports.module.scss';

interface Report {
    id: number;
    targetId: number;
    recipeId?: number;
    targetType: string;
    targetName?: string;
    reporterUsername?: string;
    reason?: string;
    descriptionTemp?: string;
    status: string;
    createdAt: string;
}

const ModeratorReports: React.FC = () => {
    const navigate = useNavigate();
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    
    const fetchReports = async () => {
        try {
            setLoading(true);
            const response = await getReports(page, 10, search, typeFilter || undefined, statusFilter || undefined);
            console.log("Reports API:", response);
            
            const reportsData = response?.reports ?? response?.Reports ?? response?.data ?? [];
            const mappedReports: Report[] = reportsData.map((r: any) => ({
                id: r.id ?? r.Id,
                targetId: r.targetId ?? r.TargetId,
                recipeId: r.recipeId ?? r.RecipeId,
                targetType: r.targetType ?? r.TargetType ?? 'RECIPE',
                targetName: r.targetName ?? r.TargetName,
                reporterUsername: r.reporterUsername ?? r.ReporterUsername,
                reason: r.reason ?? r.Reason ?? '',
                descriptionTemp: r.descriptionTemp ?? r.DescriptionTemp,
                status: r.status ?? r.Status ?? 'PENDING',
                createdAt: r.createdAt ?? r.CreatedAt ?? new Date().toISOString()
            }));
            
            setReports(mappedReports);
            const total = response?.total ?? response?.Total ?? mappedReports.length;
            setTotalPages(Math.ceil(total / 10));
        } catch (error) {
            console.error('Failed to fetch reports', error);
            setReports([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, [page, search, typeFilter, statusFilter]);

    useEffect(() => {
        setSearchInput(search);
    }, [search]);
    
    const handleStartReview = async (reportId: number) => {
        const report = reports.find(r => r.id === reportId);
        if (!report) return;

        if (report.status === 'PENDING') {
            // For PENDING reports, show confirmation and start review
            if (!window.confirm('Bạn có chắc muốn bắt đầu xem xét báo cáo này?')) return;

            try {
                setActionLoading(true);
                await startReviewReport(reportId);
                alert('Đã bắt đầu xem xét báo cáo.');
                await fetchReports();

                // Navigate to the target page after starting review
                handleNavigateToTarget(report);
            } catch (error) {
                alert((error as Error).message || 'Có lỗi xảy ra khi bắt đầu xem xét.');
            } finally {
                setActionLoading(false);
            }
        } else if (report.status === 'REVIEWING') {
            // For REVIEWING reports, navigate directly without API call
            handleNavigateToTarget(report);
        }
    };
    
    const handleResolveReport = async (reportId: number, isValid: boolean) => {
        const action = isValid ? 'duyệt' : 'từ chối';
        const reason = window.prompt(`Nhập lý do ${action} báo cáo:`, 'Vi phạm điều khoản cộng đồng');
        if (!reason) return;

        try {
            setActionLoading(true);
            await resolveReport(reportId, isValid, reason);
            alert(`Đã ${action} báo cáo.`);
            await fetchReports();
        } catch (error) {
            alert((error as Error).message || `Có lỗi xảy ra khi ${action} báo cáo.`);
        } finally {
            setActionLoading(false);
        }
    };

    const handleBanUser = async (userId: number) => {
        if (!window.confirm('Bạn có chắc muốn cấm tài khoản này?')) return;

        try {
            setActionLoading(true);
            await banUser(userId);
            alert('Đã cấm tài khoản.');
            await fetchReports();
        } catch (error) {
            alert((error as Error).message || 'Có lỗi xảy ra khi cấm tài khoản.');
        } finally {
            setActionLoading(false);
        }
    };
    
    const handleViewDetails = (report: Report) => {
        setSelectedReport(report);
    };

    const truncateText = (text: string, maxLength: number = 15) => {
        if (!text || text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '....';
    };

    const getTypeLabel = (type: string) => {
        switch (type?.toUpperCase()) {
            case 'RECIPE':
            case 'BÀI VIẾT':
                return 'Bài viết';
            case 'COMMENT':
            case 'BÌNH LUẬN':
                return 'Bình luận';
            case 'USER':
            case 'TÀI KHOẢN':
                return 'Tài khoản';
            default:
                return type || 'Bài viết';
        }
    };

    const getTypeColor = (type: string) => {
        switch (type?.toUpperCase()) {
            case 'RECIPE':
            case 'BÀI VIẾT':
                return 'orange';
            case 'COMMENT':
            case 'BÌNH LUẬN':
                return 'orange';
            case 'USER':
            case 'TÀI KHOẢN':
                return 'blue';
            default:
                return 'orange';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status?.toUpperCase()) {
            case 'PENDING':
                return 'Chờ xử lý';
            case 'REVIEWING':
                return 'Đang xem';
            case 'RESOLVED':
                return 'Đã duyệt';
            case 'REJECTED':
                return 'Đã từ chối';
            default:
                return status || 'Chờ xử lý';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toUpperCase()) {
            case 'PENDING':
                return 'yellow';
            case 'REVIEWING':
                return 'lightBlue';
            case 'RESOLVED':
                return 'lightGreen';
            case 'REJECTED':
                return 'red';
            default:
                return 'yellow';
        }
    };

    const handleNavigateToTarget = (report: Report) => {
        switch (report.targetType.toUpperCase()) {
            case 'RECIPE':
                navigate(`/recipes/${report.targetId}`);
                break;
            case 'COMMENT':
                if (report.recipeId) {
                    navigate(`/recipes/${report.recipeId}#comment-${report.targetId}`);
                } else {
                    alert(`Could not find recipe for comment ${report.targetId}`);
                }
                break;
            case 'USER':
                // Navigate to user profile
                navigate(`/profile?id=${report.targetId}`);
                break;
            default:
                alert(`Unknown target type: ${report.targetType}`);
        }
    };

    // Reports are already filtered by backend, just use them directly
    const paginatedReports = reports;

    if (loading) return <div className={styles.page}><div className={styles.loading}>Đang tải...</div></div>;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <h1>
                    <i className="fa-solid fa-flag" /> Quản Lý Report Vi Phạm
                </h1>
                <p>Xem và xử lý các báo cáo từ cộng đồng</p>
            </header>

            <div className={styles.filterBox}>
                <input
                    type="text"
                    placeholder="Tìm theo tiêu đề, người báo, lý do..."
                    className={styles.filterItem}
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            setSearch(searchInput);
                            setPage(1);
                        }
                    }}
                />

                <select 
                    className={styles.filterItem}
                    value={typeFilter}
                    onChange={(e) => {
                        setTypeFilter(e.target.value);
                        setPage(1);
                    }}
                >
                    <option value="">Tất cả loại</option>
                    <option value="RECIPE">Báo cáo công thức</option>
                    <option value="COMMENT">Báo cáo bình luận</option>
                    <option value="USER">Báo cáo tài khoản</option>
                </select>

                <select 
                    className={styles.filterItem}
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                    }}
                >
                    <option value="">Tất cả trạng thái</option>
                    <option value="PENDING">Chờ xử lý</option>
                    <option value="REVIEWING">Đang xem</option>
                    <option value="RESOLVED">Đã xử lý</option>
                    <option value="REJECTED">Đã từ chối</option>
                </select>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Đối tượng</th>
                            <th>Người báo</th>
                            <th>Lý do</th>
                            <th>Loại</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                                {paginatedReports.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className={styles.noData}>
                                            Không có báo cáo nào.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedReports.map((report) => (
                                        <tr key={report.id}>
                                            <td>#{report.id}</td>
                                            <td>
                                                {truncateText(report.targetName || `#${report.targetId}`, 15)}
                                            </td>
                                            <td>
                                                {report.reporterUsername || 'Ẩn danh'}
                                            </td>
                                            <td>
                                                {truncateText(report.reason || report.descriptionTemp || 'Nội dung vi phạm', 15)}
                                            </td>
                                            <td>
                                                <span className={`${styles.badge} ${styles[getTypeColor(report.targetType)]}`}>
                                                    {getTypeLabel(report.targetType)}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`${styles.badge} ${styles[getStatusColor(report.status)]}`}>
                                                    {getStatusLabel(report.status)}
                                                </span>
                                            </td>
                                            <td>
                                                <div className={styles.actionButtons}>
                                                    {report.status === 'RESOLVED' || report.status === 'REJECTED' ? (
                                                        <button 
                                                            className={styles.viewBtn}
                                                            onClick={() => handleViewDetails(report)}
                                                            disabled={actionLoading}
                                                        >
                                                            <i className="fa-solid fa-eye" /> Xem
                                                        </button>
                                                    ) : (
                                                        <>
                                                            {(report.status === 'PENDING' || report.status === 'REVIEWING') && (
                                                                <button
                                                                    className={styles.reviewBtn}
                                                                    onClick={() => handleStartReview(report.id)}
                                                                    disabled={actionLoading}
                                                                >
                                                                    <i className="fa-solid fa-magnifying-glass" /> Xem xét
                                                                </button>
                                                            )}
                                                            <button 
                                                                className={styles.approveBtn}
                                                                onClick={() => handleResolveReport(report.id, true)}
                                                                disabled={actionLoading}
                                                            >
                                                                <i className="fa-solid fa-check" /> Duyệt
                                                            </button>
                                                            <button 
                                                                className={styles.rejectBtn}
                                                                onClick={() => handleResolveReport(report.id, false)}
                                                                disabled={actionLoading}
                                                            >
                                                                <i className="fa-solid fa-xmark" /> Từ chối
                                                            </button>
                                                            {report.targetType.toUpperCase() === 'USER' && (
                                                                <button
                                                                    className={`${styles.rejectBtn}`}
                                                                    onClick={() => handleBanUser(report.targetId)}
                                                                    disabled={actionLoading}
                                                                >
                                                                    <i className="fa-solid fa-user-slash" /> Cấm
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className={styles.pagination}>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNumber) => (
                        <button
                            key={pageNumber}
                            className={`${styles.pageButton} ${pageNumber === page ? styles.activePage : ''}`}
                            onClick={() => setPage(pageNumber)}
                        >
                            {pageNumber}
                        </button>
                    ))}
                </div>
            )}

            {/* Report Details Modal */}
            {selectedReport && (
                <div className={styles.modal} onClick={() => setSelectedReport(null)}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <button
                            className={styles.modalClose}
                            onClick={() => setSelectedReport(null)}
                        >
                            ×
                        </button>

                        <h3 className={styles.modalTitle}>
                            <i className="fa-solid fa-flag"></i> Chi tiết báo cáo
                        </h3>

                        <div className={styles.modalBody}>
                            <div className={styles.detailRow}>
                                <strong>ID Báo cáo:</strong>
                                <span>#{selectedReport.id}</span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Đối tượng:</strong>
                                <span>{selectedReport.targetName || `#${selectedReport.targetId}`}</span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Loại:</strong>
                                <span className={`${styles.badge} ${styles[getTypeColor(selectedReport.targetType)]}`}>
                                    {getTypeLabel(selectedReport.targetType)}
                                </span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Người báo cáo:</strong>
                                <span>{selectedReport.reporterUsername || 'Ẩn danh'}</span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Lý do:</strong>
                                <span>{selectedReport.reason || selectedReport.descriptionTemp || 'Không có mô tả'}</span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Trạng thái:</strong>
                                <span className={`${styles.badge} ${styles[getStatusColor(selectedReport.status)]}`}>
                                    {getStatusLabel(selectedReport.status)}
                                </span>
                            </div>

                            <div className={styles.detailRow}>
                                <strong>Thời gian:</strong>
                                <span>{new Date(selectedReport.createdAt).toLocaleString('vi-VN')}</span>
                            </div>
                        </div>

                        <div className={styles.modalActions}>
                            <button
                                className={styles.viewBtn}
                                onClick={() => handleNavigateToTarget(selectedReport)}
                            >
                                <i className="fa-solid fa-external-link"></i> Xem đối tượng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModeratorReports;
