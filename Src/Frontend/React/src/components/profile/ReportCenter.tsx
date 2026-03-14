import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userReportHistoryService, type UserReportHistory } from '../../services/userReportHistoryService';
import styles from '../../styles/profile/ReportCenter.module.scss';

const PAGE_SIZE = 10;

type ReportTab = 'MY_REPORTS' | 'VIOLATIONS';

const statusOptions = [
    { value: '', label: 'Tất cả' },
    { value: 'PENDING', label: 'Chờ đợi' },
    { value: 'REVIEWING', label: 'Đang xem xét' },
    { value: 'RESOLVED', label: 'Đã giải quyết' },
    { value: 'REJECTED', label: 'Bị từ chối' }
];

const targetOptions = [
    { value: '', label: 'Tất cả' },
    { value: 'RECIPE', label: 'Công thức' },
    { value: 'COMMENT', label: 'Bình luận' },
    { value: 'USER', label: 'Tài khoản' }
];

const ReportCenter = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<ReportTab>('MY_REPORTS');
    const [myReports, setMyReports] = useState<UserReportHistory[]>([]);
    const [violations, setViolations] = useState<UserReportHistory[]>([]);
    const [myReportPage, setMyReportPage] = useState(1);
    const [violationPage, setViolationPage] = useState(1);
    const [myReportTotalPages, setMyReportTotalPages] = useState(1);
    const [violationTotalPages, setViolationTotalPages] = useState(1);
    const [myReportTotalCount, setMyReportTotalCount] = useState(0);
    const [violationTotalCount, setViolationTotalCount] = useState(0);
    const [filters, setFilters] = useState({ status: '', targetType: '' });
    const [violationTargetType, setViolationTargetType] = useState('');
    const [loading, setLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [selectedReport, setSelectedReport] = useState<UserReportHistory | null>(null);
    const [detailError, setDetailError] = useState('');

    const fetchMyReports = async () => {
        setLoading(true);
        try {
            const response = await userReportHistoryService.getMyReports({
                page: myReportPage,
                pageSize: PAGE_SIZE,
                status: filters.status || undefined,
                targetType: filters.targetType || undefined
            });
            setMyReports(response.reports);
            setMyReportTotalPages(response.totalPages);
            setMyReportTotalCount(response.totalCount);
        } catch (error) {
            console.error('Failed to fetch my reports', error);
            setMyReports([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchViolations = async () => {
        setLoading(true);
        try {
            const response = await userReportHistoryService.getReportsAgainstMe({
                page: violationPage,
                pageSize: PAGE_SIZE,
                targetType: violationTargetType || undefined
            });
            setViolations(response.reports);
            setViolationTotalPages(response.totalPages);
            setViolationTotalCount(response.totalCount);
        } catch (error) {
            console.error('Failed to fetch violations', error);
            setViolations([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'MY_REPORTS') {
            fetchMyReports();
        } else {
            fetchViolations();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, myReportPage, violationPage, filters, violationTargetType]);

    const refreshCurrentTab = () => {
        if (activeTab === 'MY_REPORTS') {
            fetchMyReports();
        } else {
            fetchViolations();
        }
    };

    const handleTabChange = (tab: ReportTab) => {
        setActiveTab(tab);
        setDetailError('');
        setSelectedReport(null);
    };

    const handleFilterChange = (key: 'status' | 'targetType', value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setMyReportPage(1);
    };

    const handleViolationFilterChange = (value: string) => {
        setViolationTargetType(value);
        setViolationPage(1);
    };

    const handleViewDetail = async (reportId: number) => {
        setDetailLoading(true);
        setDetailError('');
        try {
            const detail = await userReportHistoryService.getReportDetail(reportId);
            setSelectedReport(detail);
        } catch (error) {
            console.error('Failed to fetch report detail', error);
            setDetailError('Không thể tải chi tiết báo cáo.');
        } finally {
            setDetailLoading(false);
        }
    };

    const handleDeleteReport = async (report: UserReportHistory) => {
        if (report.status !== 'PENDING') {
            alert('Chỉ có thể xóa báo cáo đang chờ đợi.');
            return;
        }
        const confirmed = window.confirm('Bạn có chắc muốn xóa báo cáo này?');
        if (!confirmed) return;

        try {
            await userReportHistoryService.deleteReport(report.id);
            alert('Đã xóa báo cáo.');
            refreshCurrentTab();
        } catch (error) {
            console.error('Failed to delete report', error);
            alert('Không thể xóa báo cáo.');
        }
    };

    const currentData = useMemo(() => (
        activeTab === 'MY_REPORTS' ? myReports : violations
    ), [activeTab, myReports, violations]);

    const currentPage = activeTab === 'MY_REPORTS' ? myReportPage : violationPage;
    const totalPages = activeTab === 'MY_REPORTS' ? myReportTotalPages : violationTotalPages;
    const totalCount = activeTab === 'MY_REPORTS' ? myReportTotalCount : violationTotalCount;

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'PENDING':
                return 'Chờ đợi';
            case 'REVIEWING':
                return 'Đang xem xét';
            case 'RESOLVED':
                return 'Đã giải quyết';
            case 'REJECTED':
                return 'Bị từ chối';
            default:
                return status;
        }
    };

    const getTargetTypeLabel = (targetType: string) => {
        switch (targetType) {
            case 'RECIPE':
                return 'Công thức';
            case 'COMMENT':
                return 'Bình luận';
            case 'USER':
                return 'Tài khoản';
            default:
                return targetType;
        }
    };

    const getSerialNumber = (index: number) => {
        const base = (currentPage - 1) * PAGE_SIZE;
        return base + index + 1;
    };

    const formatTarget = (report: UserReportHistory) => {
        switch (report.targetType) {
            case 'RECIPE':
                return report.targetTitle || `Công thức #${report.targetId}`;
            case 'COMMENT':
                return report.recipeId ? `Công thức #${report.recipeId}` : `Bình luận #${report.targetId}`;
            case 'USER':
                return report.targetUsername || `Tài khoản #${report.targetId}`;
            default:
                return `${report.targetType} #${report.targetId}`;
        }
    };

    // Hàm xử lý navigation đến đối tượng báo cáo
    const getReportTargetLink = (report: UserReportHistory): string | null => {
        const { targetType, targetId, recipeId } = report;

        switch (targetType) {
            case 'RECIPE':
                return `/recipes/${targetId}`;
            case 'USER':
                return `/profile?id=${targetId}`;
            case 'COMMENT':
                if (recipeId) {
                    return `/recipes/${recipeId}?commentId=${targetId}`;
                }
                return null;
            default:
                return null;
        }
    };

    // Hàm xử lý click vào đối tượng báo cáo
    const handleTargetClick = (report: UserReportHistory) => {
        const link = getReportTargetLink(report);
        if (link) {
            navigate(link);
        } else {
            console.log('Cannot navigate for this report target type:', report.targetType);
        }
    };

    // Kiểm tra xem đối tượng có thể click được không
    const isTargetClickable = (report: UserReportHistory): boolean => {
        return getReportTargetLink(report) !== null;
    };

    const renderTableRows = () => {
        if (loading) {
            return (
                <tr>
                    <td colSpan={6} className={styles.tableLoading}>
                        <i className="fa-solid fa-spinner fa-spin"></i> Đang tải...
                    </td>
                </tr>
            );
        }

        if (!currentData.length) {
            return (
                <tr>
                    <td colSpan={6} className={styles.tableEmpty}>
                        Không có dữ liệu
                    </td>
                </tr>
            );
        }

        return currentData.map((report, index) => (
            <tr key={report.id}>
                <td>{getSerialNumber(index)}</td>
                <td className={styles.targetType}>
                    {getTargetTypeLabel(report.targetType)}
                </td>
                <td>
                    <div className={styles.targetInfo}>
                        <strong>{formatTarget(report)}</strong>
                        <span>{report.reason}</span>
                    </div>
                </td>
                <td>
                    <span className={`${styles.statusBadge} ${styles[`status${report.status}`] || styles.statusNeutral}`}>
                        {getStatusLabel(report.status)}
                    </span>
                </td>
                <td>{new Date(report.createdAt).toLocaleDateString('vi-VN')}</td>
                <td>
                    <div className={styles.actionGroup}>
                        {isTargetClickable(report) && (
                            <button
                                className={styles.viewTargetButton}
                                onClick={() => handleTargetClick(report)}
                                title="Xem đối tượng"
                            >
                                <i className="fa-solid fa-arrow-right"></i>
                            </button>
                        )}
                        <button
                            className={styles.eyeButton}
                            onClick={() => handleViewDetail(report.id)}
                            title="Xem chi tiết"
                        >
                            <i className="fa-solid fa-eye"></i>
                        </button>
                        {activeTab === 'MY_REPORTS' && report.status === 'PENDING' && (
                            <button
                                className={styles.deleteButton}
                                onClick={() => handleDeleteReport(report)}
                                title="Xóa báo cáo"
                            >
                                <i className="fa-solid fa-trash"></i>
                            </button>
                        )}
                    </div>
                </td>
            </tr>
        ));
    };

    const renderPagination = () => {
        if (totalPages <= 1) return null;

        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);

        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        const changePage = (page: number) => {
            if (activeTab === 'MY_REPORTS') {
                setMyReportPage(page);
            } else {
                setViolationPage(page);
            }
        };

        const pageButtons = [];
        for (let i = startPage; i <= endPage; i++) {
            pageButtons.push(
                <button
                    key={i}
                    className={`${styles.pageButton} ${i === currentPage ? styles.active : ''}`}
                    onClick={() => changePage(i)}
                >
                    {i}
                </button>
            );
        }

        return (
            <div className={styles.paginationWrapper}>
                <button
                    className={styles.pageButton}
                    onClick={() => changePage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                >
                    <i className="fa-solid fa-chevron-left"></i>
                </button>

                {startPage > 1 && (
                    <>
                        <button className={styles.pageButton} onClick={() => changePage(1)}>1</button>
                        {startPage > 2 && <span className={styles.dots}>...</span>}
                    </>
                )}

                {pageButtons}

                {endPage < totalPages && (
                    <>
                        {endPage < totalPages - 1 && <span className={styles.dots}>...</span>}
                        <button className={styles.pageButton} onClick={() => changePage(totalPages)}>{totalPages}</button>
                    </>
                )}

                <button
                    className={styles.pageButton}
                    onClick={() => changePage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                >
                    <i className="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        );
    };

    const closeDetailModal = () => {
        setSelectedReport(null);
        setDetailError('');
    };

    return (
        <div className={styles.centerContainer}>
            <div className={styles.header}>
                <div>
                    <h2>Trung tâm báo cáo</h2>
                    <p>Theo dõi báo cáo của bạn và các vi phạm liên quan</p>
                </div>
            </div>

            <div className={styles.tabSwitcher}>
                <button
                    className={`${styles.tabButton} ${activeTab === 'MY_REPORTS' ? styles.active : ''}`}
                    onClick={() => handleTabChange('MY_REPORTS')}
                >
                    <i className="fa-solid fa-flag"></i> Báo cáo của bạn
                </button>
                <button
                    className={`${styles.tabButton} ${activeTab === 'VIOLATIONS' ? styles.active : ''}`}
                    onClick={() => handleTabChange('VIOLATIONS')}
                >
                    <i className="fa-solid fa-shield"></i> Vi phạm của bạn
                </button>
            </div>

            {activeTab === 'MY_REPORTS' && (
                <div className={styles.filters}>
                    <div className={styles.filterGroup}>
                        <label>Trạng thái</label>
                        <select
                            value={filters.status}
                            onChange={(e) => handleFilterChange('status', e.target.value)}
                        >
                            {statusOptions.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.filterGroup}>
                        <label>Loại đối tượng</label>
                        <select
                            value={filters.targetType}
                            onChange={(e) => handleFilterChange('targetType', e.target.value)}
                        >
                            {targetOptions.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {activeTab === 'VIOLATIONS' && (
                <>
                    <div className={styles.notice}>
                        Chỉ hiển thị các báo cáo đã được xử lý (Đã giải quyết) liên quan tới bạn.
                    </div>
                    <div className={styles.filters}>
                        <div className={styles.filterGroup}>
                            <label>Loại vi phạm</label>
                            <select
                                value={violationTargetType}
                                onChange={(e) => handleViolationFilterChange(e.target.value)}
                            >
                                {targetOptions.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </>
            )}

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>STT</th>
                            <th>Loại</th>
                            <th>Đối tượng</th>
                            <th>Trạng thái</th>
                            <th>Tạo lúc</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>{renderTableRows()}</tbody>
                </table>
            </div>

            <div className={styles.tableFooter}>
                <span>Tổng cộng: {totalCount}</span>
                <div className={styles.paginationSection}>
                    {renderPagination()}
                    {totalPages > 1 && (
                        <div className={styles.pageInfo}>Trang {currentPage} / {totalPages}</div>
                    )}
                </div>
            </div>

            {selectedReport && (
                <div className={styles.modalOverlay} onClick={closeDetailModal}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Chi tiết báo cáo #{selectedReport.id}</h3>
                            <button onClick={closeDetailModal}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        {detailLoading ? (
                            <div className={styles.modalLoading}>
                                <i className="fa-solid fa-spinner fa-spin"></i> Đang tải...
                            </div>
                        ) : detailError ? (
                            <div className={styles.modalError}>{detailError}</div>
                        ) : (
                            <div className={styles.modalBody}>
                                <p><strong>Đối tượng:</strong> {formatTarget(selectedReport)}</p>
                                <p><strong>Lý do:</strong> {selectedReport.reason}</p>
                                <p><strong>Trạng thái:</strong> {selectedReport.status}</p>
                                <p><strong>Ngày tạo:</strong> {new Date(selectedReport.createdAt).toLocaleString('vi-VN')}</p>
                                {selectedReport.handledAt && (
                                    <p><strong>Xử lý lúc:</strong> {new Date(selectedReport.handledAt).toLocaleString('vi-VN')}</p>
                                )}
                                {selectedReport.handledByUsername && (
                                    <p><strong>Moderator:</strong> {selectedReport.handledByUsername}</p>
                                )}
                                {selectedReport.handledReason && (
                                    <p><strong>Kết luận:</strong> {selectedReport.handledReason}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportCenter;
