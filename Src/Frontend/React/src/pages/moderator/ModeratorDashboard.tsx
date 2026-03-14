import React, { useEffect, useState } from 'react';
import { getDashboardStatistics, type DashboardStatistics } from '../../services/moderatorService';
import styles from '../../styles/ModeratorDashboard.module.scss';

const ModeratorDashboard: React.FC = () => {
    const [stats, setStats] = useState<DashboardStatistics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dateFilter, setDateFilter] = useState<'today' | 'month' | 'year'>('today');
    const [view, setView] = useState<'personal' | 'global'>('personal');

    useEffect(() => {
        const loadStats = async () => {
            try {
                setLoading(true);
                setError('');
                const data = await getDashboardStatistics(dateFilter, view);
                setStats(data);
            } catch (err) {
                console.error(err);
                setError((err as Error).message || 'Không thể tải thống kê.');
            } finally {
                setLoading(false);
            }
        };

        loadStats();
    }, [dateFilter, view]);

    if (loading) {
        return <div className={styles.page}><div className={styles.loading}>Đang tải dữ liệu...</div></div>;
    }

    if (error) {
        return <div className={styles.page}><div className={styles.error}>{error}</div></div>;
    }

    if (!stats) {
        return null;
    }

    // Format number with commas
    const formatNumber = (num: number) => {
        return num.toLocaleString('vi-VN');
    };

    // Get chart title based on dateFilter and view
    const getChartTitle = () => {
        const baseText = view === 'personal' ? 'Báo cáo đã xử lý' : 'Báo cáo';
        switch (dateFilter) {
            case 'today':
                return `${baseText} theo 6 giờ`;
            case 'month':
                return `${baseText} theo ngày`;
            case 'year':
                return `${baseText} theo tháng`;
            default:
                return `${baseText}`;
        }
    };

    // Prepare chart data
    const now = new Date();
    const currentHour = now.getHours();
    const currentBucketStart = Math.floor(currentHour / 6) * 6;
    const numDataPoints = stats.dailyReports.length;

    const lineChartData = stats.dailyReports.map((item, index) => {
        let dateLabel = item.date;
        
        if (dateFilter === 'today') {
            const bucketOffset = numDataPoints - 1 - index;
            let bucketStartHour = currentBucketStart - (bucketOffset * 6);
            
            // Handle negative hours by wrapping around the 24-hour clock
            while (bucketStartHour < 0) {
                bucketStartHour += 24;
            }
            bucketStartHour %= 24; // Ensure it's within 0-23

            dateLabel = `${bucketStartHour}-${bucketStartHour + 6}h`;
        } else if (dateFilter === 'month') {
            // Format: yyyy-MM-dd
            if (item.date.includes('-') && item.date.split('-').length === 3) {
                const date = new Date(item.date);
                dateLabel = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            }
        } else if (dateFilter === 'year') {
            // Format: yyyy-MM
            if (item.date.includes('-') && item.date.split('-').length === 2) {
                const [year, month] = item.date.split('-');
                dateLabel = `T${month}/${year.slice(-2)}`;
            }
        }
        
        return {
            date: dateLabel,
            fullDate: item.date,
            count: item.count
        };
    });

    // Report type distribution
    const reportTypeData = stats.reportTypeDistribution || [];

    // Top violators
    const topViolators = stats.topViolators || [];

    // Top trust scores
    const topTrustScores = stats.topTrustScores || [];

    // Calculate max count for line chart
    const maxCount = Math.max(...lineChartData.map(d => d.count), 1);
    const minCount = Math.min(...lineChartData.map(d => d.count), 0);
    const range = maxCount - minCount || 1;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div>
                    <h1>
                        <i className="fa-solid fa-chart-line" /> Thống Kê Hệ Thống
                    </h1>
                    <p>
                        {view === 'personal' 
                            ? 'Theo dõi hoạt động moderation của bạn' 
                            : 'Theo dõi hoạt động và hiệu suất moderation toàn hệ thống'}
                    </p>
                </div>
                <div className={styles.headerControls}>
                    <div className={styles.viewToggle}>
                        <button
                            className={`${styles.viewToggleBtn} ${view === 'personal' ? styles.active : ''}`}
                            onClick={() => setView('personal')}
                            title="Xem dữ liệu riêng của bạn"
                        >
                            <i className="fa-solid fa-user" /> Cá nhân
                        </button>
                        <button
                            className={`${styles.viewToggleBtn} ${view === 'global' ? styles.active : ''}`}
                            onClick={() => setView('global')}
                            title="Xem dữ liệu toàn hệ thống"
                        >
                            <i className="fa-solid fa-globe" /> Toàn hệ thống
                        </button>
                    </div>
                    <div className={styles.dateFilters}>
                        <button
                            className={`${styles.dateFilterBtn} ${dateFilter === 'today' ? styles.active : ''}`}
                            onClick={() => setDateFilter('today')}
                        >
                            Hôm nay
                        </button>
                        <button
                            className={`${styles.dateFilterBtn} ${dateFilter === 'month' ? styles.active : ''}`}
                            onClick={() => setDateFilter('month')}
                        >
                            Tháng này
                        </button>
                        <button
                            className={`${styles.dateFilterBtn} ${dateFilter === 'year' ? styles.active : ''}`}
                            onClick={() => setDateFilter('year')}
                        >
                            Năm nay
                        </button>
                    </div>
                </div>
            </header>

            <div className={styles.statsCards}>
                <div className={`${styles.statCard} ${styles.redCard}`}>
                    <i className="fa-solid fa-flag" />
                    <div className={styles.statValue}>{formatNumber(stats.totalReports)}</div>
                    <div className={styles.statLabel}>
                        {view === 'personal' ? 'Báo cáo xử lý' : 'Tổng báo cáo'}
                    </div>
                </div>
                <div className={`${styles.statCard} ${styles.greenCard}`}>
                    <i className="fa-solid fa-check" />
                    <div className={styles.statValue}>{formatNumber(stats.approvedRecipes)}</div>
                    <div className={styles.statLabel}>
                        {view === 'personal' ? 'Bài viết duyệt' : 'Bài viết duyệt'}
                    </div>
                </div>
                <div className={`${styles.statCard} ${styles.orangeCard}`}>
                    <i className="fa-solid fa-clock" />
                    <div className={styles.statValue}>{formatNumber(stats.pendingRecipes)}</div>
                    <div className={styles.statLabel}>Bài viết chờ</div>
                </div>
                <div className={`${styles.statCard} ${styles.grayCard}`}>
                    <i className="fa-solid fa-xmark" />
                    <div className={styles.statValue}>{formatNumber(stats.rejectedRecipes)}</div>
                    <div className={styles.statLabel}>
                        {view === 'personal' ? 'Bài viết từ chối' : 'Bài viết từ chối'}
                    </div>
                </div>
            </div>

            <div className={styles.chartsContainer}>
                <div className={styles.chartCard}>
                    <h3>
                        <i className="fa-solid fa-chart-line" /> {getChartTitle()}
                    </h3>
                    <div className={styles.lineChart}>
                        <div className={styles.lineChartLegend}>
                            <span className={styles.legendSquare} style={{ backgroundColor: '#ef4444' }}></span>
                            <span>Số lượng</span>
                        </div>
                        <div className={styles.lineChartContainer}>
                            <svg viewBox="0 0 700 200" className={styles.lineChartSvg}>
                                <defs>
                                    <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
                                        <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                {/* Grid lines */}
                                {[0, 25, 50, 75, 100].map((y, i) => (
                                    <line
                                        key={i}
                                        x1="40"
                                        y1={180 - (y / 100) * 160}
                                        x2="680"
                                        y2={180 - (y / 100) * 160}
                                        stroke="#e2e8f0"
                                        strokeWidth="1"
                                        strokeDasharray="2,2"
                                    />
                                ))}
                                {/* Area under line */}
                                <path
                                    d={`M 40,180 ${lineChartData.map((item, index) => {
                                        const x = 40 + (index * 640) / (lineChartData.length - 1 || 1);
                                        const y = 180 - ((item.count - minCount) / range) * 160;
                                        return `L ${x},${y}`;
                                    }).join(' ')} L ${40 + (640)},180 Z`}
                                    fill="url(#lineGradient)"
                                />
                                {/* Line */}
                                <polyline
                                    points={lineChartData.map((item, index) => {
                                        const x = 40 + (index * 640) / (lineChartData.length - 1 || 1);
                                        const y = 180 - ((item.count - minCount) / range) * 160;
                                        return `${x},${y}`;
                                    }).join(' ')}
                                    fill="none"
                                    stroke="#ef4444"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                                {/* Data points */}
                                {lineChartData.map((item, index) => {
                                    const x = 40 + (index * 640) / (lineChartData.length - 1 || 1);
                                    const y = 180 - ((item.count - minCount) / range) * 160;
                                    return (
                                        <circle
                                            key={index}
                                            cx={x}
                                            cy={y}
                                            r="4"
                                            fill="#ef4444"
                                            stroke="#fff"
                                            strokeWidth="2"
                                        />
                                    );
                                })}
                            </svg>
                            <div className={styles.lineChartLabels}>
                                {lineChartData.map((item, index) => (
                                    <div key={index} className={styles.lineChartLabel}>
                                        {item.date}
                                    </div>
                                ))}
                            </div>
                            <div className={styles.lineChartYAxis}>
                                {[0, 25, 50, 75, 100].map((val, i) => (
                                    <span key={i}>{Math.round(minCount + (val / 100) * range)}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.chartCard}>
                    <h3>
                        <i className="fa-solid fa-chart-pie" /> Phân loại báo cáo
                    </h3>
                    <div className={styles.donutChart}>
                        <svg viewBox="0 0 200 200" className={styles.donutSvg}>
                            {(() => {
                                const total = reportTypeData.reduce((sum, item) => sum + item.count, 0);
                                if (total === 0) {
                                    return (
                                        <circle
                                            cx="100"
                                            cy="100"
                                            r="80"
                                            fill="none"
                                            stroke="#e2e8f0"
                                            strokeWidth="20"
                                        />
                                    );
                                }
                                
                                const radius = 80;
                                const circumference = 2 * Math.PI * radius;
                                let currentOffset = 0;
                                const colors = ['#ef4444', '#f59e0b', '#3b82f6'];
                                
                                return reportTypeData.map((item, index) => {
                                    const percentage = item.count / total;
                                    const dashArray = `${circumference * percentage} ${circumference}`;
                                    const dashOffset = -currentOffset;
                                    currentOffset += circumference * percentage;
                                    const color = colors[index % colors.length];
                                    
                                    return (
                                        <circle
                                            key={index}
                                            cx="100"
                                            cy="100"
                                            r={radius}
                                            fill="none"
                                            stroke={color}
                                            strokeWidth="20"
                                            strokeDasharray={dashArray}
                                            strokeDashoffset={dashOffset}
                                            transform="rotate(-90 100 100)"
                                            strokeLinecap="round"
                                        />
                                    );
                                });
                            })()}
                        </svg>
                        <div className={styles.donutCenter}>
                            <div className={styles.donutTotal}>
                                {reportTypeData.reduce((sum, item) => sum + item.count, 0)}
                            </div>
                            <div className={styles.donutLabel}>Tổng báo cáo</div>
                        </div>
                    </div>
                    <div className={styles.legend}>
                        {reportTypeData.map((item, index) => {
                            const colors = ['#ef4444', '#f59e0b', '#3b82f6'];
                            return (
                                <div key={index} className={styles.legendItem}>
                                    <span className={styles.legendColor} style={{ backgroundColor: colors[index % colors.length] }}></span>
                                    <span>{item.type}: {item.count}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {view === 'global' && (
                <div className={styles.topListsContainer}>
                    <div className={styles.topListCard}>
                        <h3>
                            <i className="fa-solid fa-flag" /> Top 5 vi phạm nhiều nhất
                        </h3>
                        {topViolators.length > 0 ? (
                            <ul className={styles.topList}>
                                {topViolators.map((item, index) => (
                                    <li key={index} className={styles.topListItem}>
                                        <span className={styles.rank}>{index + 1}.</span>
                                        <span className={styles.username}>{item.username}</span>
                                        <span className={styles.count}>- {item.violationCount} lần</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className={styles.noData}>Chưa có dữ liệu</div>
                        )}
                    </div>

                    <div className={styles.topListCard}>
                        <h3>
                            <i className="fa-solid fa-shield" /> Top 5 Trust Score cao
                        </h3>
                        {topTrustScores.length > 0 ? (
                            <ul className={styles.topList}>
                                {topTrustScores.map((item, index) => (
                                    <li key={index} className={styles.topListItem}>
                                        <span className={styles.rank}>{index + 1}.</span>
                                        <span className={styles.username}>{item.username}</span>
                                        <span className={styles.score}>- {item.trustScore}/100</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className={styles.noData}>Chưa có dữ liệu</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModeratorDashboard;
