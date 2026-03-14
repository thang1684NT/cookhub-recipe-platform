// src/pages/admin/AdminDashboard.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import AdminSidebar from '../../components/admin/sidebar/AdminSidebar';
import AdminTopbar from '../../components/admin/topbar/AdminTopbar'; // nếu bạn đã có topbar riêng
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { apiClient } from '../../services/apiClient';
import {
  Bell,
  Users,
  Utensils,
  Flag,
  TrendingUp,
  Shield,
  Settings,
  Heart,
  AlertTriangle,
  Clock,
  Award,
  Activity
} from 'lucide-react';
import styles from '../../styles/admin/AdminDashboard.module.scss';
// ==================== INTERFACE CHO CUSTOM RANGE STATS ====================
interface CustomRangeStatsResponseDto {
  userGrowth: Array<{ date: string; count: number }>;
  recipeGrowth: Array<{ date: string; count: number }>;
  reportsByType: Array<{
    date: string;
    userReports: number;
    recipeReports: number;
    commentReports: number;
  }>;
  recipeApprovals: Array<{
    date: string;
    approved: number;
    rejected: number;
  }>;
}
import { useNavigate } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);
// ==================== THÊM INTERFACE MỚI ====================
interface CustomStatsData {
  userGrowth: Array<{ date: string; count: number }>;
  recipeGrowth: Array<{ date: string; count: number }>;
  reportsByType: Array<{
    date: string;
    userReports: number;
    recipeReports: number;
    commentReports: number;
  }>;
  recipeApprovals: Array<{
    date: string;
    approved: number;
    rejected: number;
    pending: number;
  }>;

  reportStatusByMonth: Array<{
    date: string;
    pending: number;
    reviewing: number;
    resolved: number;
    rejected: number;
  }>;
}

type TimeRangeType = 'day' | 'week' | 'month' | 'year' | 'custom';
// ==================== TYPES ====================
interface OverviewStats {
  totalUsers: number;
  totalApprovedRecipes: number;
  totalPendingRecipes: number;
  totalFavorites: number;
  pendingReports: number;
  favoritesGrowthPercentage?: string;
}

interface GrowthItem {
  date: string;
  newUsers: number;
  newRecipes: number;
}

interface UserGrowthItem {
  month: string;
  count: number;
}

interface RecipeGrowthItem {
  month: string;
  count: number;
}

interface ReportStatsItem {
  month: string;
  pending: number;
  reviewing: number;
  resolved: number;
  rejected: number;
}

interface TopChef {
  userId: number;
  username: string;
  avatarUrl?: string;
  fullName: string;
  level: string;
  trustScore: number;
  recipeCount: number;
  favoriteCount: number;
}

interface LatestRecipe {
  id: number;
  title: string;
  authorUsername: string;
  createdAt: string;
  status: string;
}

interface LatestUser {
  id: number;
  username: string;
  fullName: string;
  createdAt: string;
  status: string;
}

interface CategoryDistribution {
  name: string;
  count: number;
}

interface TopRecipe {
  id: number;
  title: string;
  likeCount: number;
  reportCount: number;
  authorUsername: string;
}

interface TopReportedUser {
  userId: number;
  username: string;
  fullName: string;
  reportCount: number;
  status: string;
}

interface KPIStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  approvedRecipes: number;
  pendingRecipes: number;
  newRecipesToday: number;
  pendingReports: number;
  newReportsToday: number;
}

interface AdminAlert {
  type: 'warning' | 'danger';
  title: string;
  message: string;
  count: number;
}

// ==================== NAV ITEMS ====================
const NAV_ITEMS = [
  { icon: TrendingUp, label: 'Dashboard', key: 'dashboard' },
  { icon: Users, label: 'Người dùng', key: 'users' },
  { icon: Utensils, label: 'Công thức', key: 'recipes' },
  { icon: Flag, label: 'Báo cáo', key: 'reports' },
  { icon: Shield, label: 'Moderator', key: 'moderator' },
  { icon: Settings, label: 'Cài đặt', key: 'settings' },
];


// ==================== useState  ====================

// ==================== HELPER FUNCTIONS ====================
const formatTimeAgo = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'Vừa xong';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Vừa xong';
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
};

// ==================== SUB COMPONENTS ====================

interface StatCardProps {
  icon: React.ElementType;
  value: number | string;
  label: string;
  change?: string;
  changeType?: 'positive' | 'negative';
  variant: 'users' | 'recipes' | 'reports' | 'revenue';
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, value, label, change, changeType, variant }) => {
  const iconVariantClass = {
    users: styles.statCardIconUsers,
    recipes: styles.statCardIconRecipes,
    reports: styles.statCardIconReports,
    revenue: styles.statCardIconRevenue
  }[variant];

  const changeClass = changeType === 'positive' ? styles.statCardChangePositive : styles.statCardChangeNegative;

  return (
    <div className={styles.statCard}>
      <div className={`${styles.statCardIcon} ${iconVariantClass}`}>
        <Icon />
      </div>
      <div className={styles.statCardValue}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      <div className={styles.statCardLabel}>{label}</div>
      {change && <div className={`${styles.statCardChange} ${changeClass}`}>{change}</div>}
    </div>
  );
};

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, children }) => (
  <div className={styles.chartCard}>
    <h3 className={styles.chartCardTitle}>{title}</h3>
    <div className={styles.chartCardContainer}>{children}</div>
  </div>
);

interface TableCardProps {
  title: string;
  children: React.ReactNode;
}

const TableCard: React.FC<TableCardProps> = ({ title, children }) => (
  <div className={styles.tableCard}>
    <div className={styles.tableCardHeader}>{title}</div>
    <div className={styles.tableCardBody}>{children}</div>
  </div>
);






// ==================== MAIN COMPONENT ====================
export default function AdminDashboard() {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [activeTab, setActiveTab] = useState<'recipes' | 'users' | 'chefs'>('recipes');
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true); // THÊM DÒNG NÀY
  const navigate = useNavigate();
  // Thêm state mới (đặt ngay dưới các useState khác)
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false); // Đánh dấu đã đọc
  // 1. Overview
  const [stats, setStats] = useState<OverviewStats | null>(null);

  // 2. Alerts
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);

  // 3. Growth 14 days
  const [growth, setGrowth] = useState<GrowthItem[]>([]);

  // 4-6. Latest & Top
  const [latestRecipes, setLatestRecipes] = useState<LatestRecipe[]>([]);
  const [latestUsers, setLatestUsers] = useState<LatestUser[]>([]);
  const [topChefs, setTopChefs] = useState<TopChef[]>([]);

  // 7. Category Distribution
  const [categories, setCategories] = useState<CategoryDistribution[]>([]);

  // 8. Report Stats
  const [reportStats, setReportStats] = useState<ReportStatsItem[]>([]);

  // 9-10. User & Recipe Growth
  const [userGrowth, setUserGrowth] = useState<UserGrowthItem[]>([]);
  const [recipeGrowth, setRecipeGrowth] = useState<RecipeGrowthItem[]>([]);

  // 11-12. Top Recipes & Top Reported Users
  const [topRecipes, setTopRecipes] = useState<TopRecipe[]>([]);
  const [topReportedUsers, setTopReportedUsers] = useState<TopReportedUser[]>([]);

  // 13. KPI
  const [kpi, setKPI] = useState<KPIStats | null>(null);

// ==================== THỐNG KÊ TÙY CHỈNH - NÂNG CẤP ====================
const [customStats, setCustomStats] = useState<CustomStatsData | null>(null);
const [customLoading, setCustomLoading] = useState(false);
const [timeRangeType, setTimeRangeType] = useState<TimeRangeType>('month');

// Tính toán ngày mặc định
const today = new Date();
const getDefaultDates = (type: TimeRangeType): [string, string] => {
  const end = new Date(today);
  let start = new Date(today);
  
  switch (type) {
    case 'day':
      start.setDate(today.getDate() - 7); // 7 ngày gần nhất
      break;
    case 'week':
      start.setDate(today.getDate() - 28); // 4 tuần gần nhất
      break;
    case 'month':
      start.setMonth(today.getMonth() - 6); // 6 tháng gần nhất
      break;
    case 'year':
      start.setFullYear(today.getFullYear() - 2); // 2 năm gần nhất
      break;
    case 'custom':
      start.setDate(today.getDate() - 30); // Mặc định 30 ngày
      break;
  }
  
  return [
    start.toISOString().split('T')[0],
    end.toISOString().split('T')[0]
  ];
};

const [fromDate, setFromDate] = useState(getDefaultDates('month')[0]);
const [toDate, setToDate] = useState(getDefaultDates('month')[1]);

// Load custom stats
const loadCustomStats = useCallback(async () => {
  setCustomLoading(true);
  try {
    const res = await apiClient.get(
      `/api/admin/stats/custom-range?from=${fromDate}&to=${toDate}`
    );
    setCustomStats(res.data);


  } catch (err) {
    console.error('Lỗi tải thống kê:', err);
    toast.error('Lỗi tải thống kê tùy chỉnh');
  } finally {
    setCustomLoading(false);
  }
}, [fromDate, toDate]);

// Tự động load khi thay đổi khoảng thời gian
useEffect(() => {
  loadCustomStats();
}, [loadCustomStats]);

// Xử lý thay đổi loại thời gian
const handleTimeRangeChange = (type: TimeRangeType) => {
  setTimeRangeType(type);
  if (type !== 'custom') {
    const [start, end] = getDefaultDates(type);
    setFromDate(start);
    setToDate(end);
  }
};

  // ==================== MODAL STATES & FUNCTIONS ====================
  // ==================== MODAL STATES & FUNCTIONS (SIÊU XỊN - FETCH CHI TIẾT) ====================
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'recipe' | 'user' | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const openModal = async (type: 'recipe' | 'user', item: any) => {
    setModalType(type);
    setSelectedItem(item);
    setDetailData(null);
    setDetailLoading(true);

    try {
      let data: any;

      if (type === 'recipe') {
        const res = await apiClient.get(`/api/recipes/${item.id}`);

        data = res.data; // ← SỬA Ở ĐÂY: res.data chứ không phải res.data.data
      } else if (type === 'user') {
        const userId = item.id || item.userId;
        const res = await apiClient.get(`/api/users/${userId}`);

        data = res.data; // ← SỬA Ở ĐÂY
      }

      setDetailData(data);
      setModalOpen(true); // Mở modal khi có data
    } catch (err: any) {
      console.error('Lỗi:', err);
      toast.error('Không thể tải chi tiết');
      setDetailLoading(false);
    } finally {
      setDetailLoading(false);
    }
  };
  const closeModal = () => {
    setModalOpen(false);
    setModalType(null);
    setSelectedItem(null);
    setDetailData(null);
  };

  // ==================== MODAL COMPONENT (ĐẸP NHƯ FILAMENT) ====================
  interface DetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }

  const DetailModal: React.FC<DetailModalProps> = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
      <div className={styles.modalOverlay} onClick={onClose}>
        <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <div className={styles.modalHeader}>
            <h2>{title}</h2>
            <button onClick={onClose} className={styles.modalCloseBtn}>×</button>
          </div>
          <div className={styles.modalBody}>
            {children}
          </div>
        </div>
      </div>
    );
  };
  // Fetch All Data
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);

        const [
          overviewRes,
          alertsRes,
          growthRes,
          latestRecipesRes,
          latestUsersRes,
          topChefsRes,
          categoryRes,
          reportStatsRes,
          userGrowthRes,
          recipeGrowthRes,
          topRecipesRes,
          topReportedUsersRes,
          kpiRes
        ] = await Promise.all([
          apiClient.get('/api/admin/stats/overview'),
          apiClient.get('/api/admin/stats/alerts'),
          apiClient.get('/api/admin/stats/growth?days=14'),
          apiClient.get('/api/admin/stats/latest-recipes?limit=10'),
          apiClient.get('/api/admin/stats/latest-users?limit=10'),
          apiClient.get('/api/admin/stats/top-users?limit=10'),
          apiClient.get('/api/admin/stats/category-distribution'),
          apiClient.get('/api/admin/stats/report-stats?months=12'),
          apiClient.get('/api/admin/stats/user-growth?months=12'),
          apiClient.get('/api/admin/stats/recipe-growth?months=12'),
          apiClient.get('/api/admin/stats/top-recipes?limit=10'),
          apiClient.get('/api/admin/stats/top-reported-users?limit=10'),
          apiClient.get('/api/admin/stats/kpi')
        ]);


        


        // FIX CHÍ MẠNG TẠI ĐÂY – CHỈ CẦN DÁN ĐOẠN NÀY THAY CHO CÁI CŨ
        setStats(overviewRes.data);
        setAlerts(Array.isArray(alertsRes.data) ? alertsRes.data : alertsRes.data?.data || []);

        // Growth 14 ngày: API trả { data: [...] }
        setGrowth(growthRes.data?.data || []);

        setLatestRecipes(latestRecipesRes.data || []);
        setLatestUsers(latestUsersRes.data || []);

        // Top Chefs: backend trả null nếu chưa có → để mảng rỗng
        setTopChefs(Array.isArray(topChefsRes.data) ? topChefsRes.data : topChefsRes.data?.data || []);

        // Category: { data: [...] }
        setCategories(categoryRes.data?.data || []);

        // Report Stats: { data: [...] }
        setReportStats(reportStatsRes.data?.data || []);

        // User & Recipe Growth: { data: [...] }
        setUserGrowth(userGrowthRes.data?.data || []);
        setRecipeGrowth(recipeGrowthRes.data?.data || []);

        setTopRecipes(topRecipesRes.data || []);
        setTopReportedUsers(topReportedUsersRes.data || []);
        setKPI(kpiRes.data);


      } catch (err: any) {
        console.error(err);
        toast.error('Lỗi tải dữ liệu dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);


  const getImageUrl = (url: string | null | undefined): string => {
    if (!url) return '/default-avatar.png'; // hoặc ảnh mặc định của mày
    if (url.startsWith('http')) return url;
    return `https://localhost:7060${url}`;
  };
  // Chart Data

  // 1. Growth 14 days
  const growthChartData = {
    labels: growth.map((g) => format(new Date(g.date), 'dd/MM', { locale: vi })),
    datasets: [
      {
        label: 'Người dùng mới',
        data: growth.map((g) => g.newUsers),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'Công thức mới',
        data: growth.map((g) => g.newRecipes),
        borderColor: '#C43B15',
        backgroundColor: 'rgba(196, 59, 21, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  // 2. Category Distribution
  const categoryChartData = {
    labels: categories.slice(0, 10).map(c => c.name),
    datasets: [
      {
        data: categories.slice(0, 10).map(c => c.count),
        backgroundColor: [
          '#dc2626', '#16a34a', '#f59e0b', '#3b82f6', '#6b7280',
          '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#84cc16'
        ],
        borderWidth: 3,
        borderColor: '#fff',
        hoverOffset: 10
      }
    ]
  };

  // 3. Report Stats (Stacked Bar)
  // 3. Report Stats – Grouped Bar (4 cột riêng mỗi tháng)
  const reportStatsChartData = {
    labels: reportStats.map(r => r.month),
    datasets: [
      {
        label: 'Pending',
        data: reportStats.map(r => r.pending),
        backgroundColor: '#fbbf24', // Vàng
        borderColor: '#f59e0b',
        borderWidth: 1,
      },
      {
        label: 'Reviewing',
        data: reportStats.map(r => r.reviewing),
        backgroundColor: '#3b82f6', // Xanh dương
        borderColor: '#2563eb',
        borderWidth: 1,
      },
      {
        label: 'Resolved',
        data: reportStats.map(r => r.resolved),
        backgroundColor: '#10b981', // Xanh lá
        borderColor: '#059669',
        borderWidth: 1,
      },
      {
        label: 'Rejected',
        data: reportStats.map(r => r.rejected),
        backgroundColor: '#ef4444', // Đỏ
        borderColor: '#dc2626',
        borderWidth: 1,
      }
    ]
  };
  // 4. User & Recipe Growth (Combined)
  const growthMonthlyChartData = {
    labels: userGrowth.map(u => u.month),
    datasets: [
      {
        label: 'Người dùng',
        data: userGrowth.map(u => u.count),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'Công thức',
        data: recipeGrowth.map(r => r.count),
        borderColor: '#C43B15',
        backgroundColor: 'rgba(196, 59, 21, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: true, position: 'top' as const } },
    scales: { y: { beginAtZero: true } }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const, labels: { padding: 15, usePointStyle: true } }
    }
  };

  const groupedBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
      },
    },
    interaction: {
      mode: 'nearest' as const,     // ← Thêm "as const" là hết lỗi ngay!
      axis: 'x' as const,
      intersect: false,
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0,0,0,0.05)',
        },
      },
    },
  };
  if (loading) {
    return (
      <div className={`${styles.adminDashboard} ${styles.adminDashboardLoading}`}>
        <div className={styles.adminDashboardLoader}>Đang tải Dashboard...</div>
      </div>
    );
  }


  const parseDate = (dateStr: string): Date => {
  const [month, year] = dateStr.split('/');
  return new Date(parseInt(year), parseInt(month) - 1, 1);
};
  return (
    <div className={styles.adminDashboard}>
      {/* SIDEBAR - FIXED */}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* MAIN CONTENT - DỒN SANG PHẢI SIDEBAR NHƯ ADMINRECIPES */}
      <div className={styles.mainWrapper}>
        {/* TOPBAR - FIXED, ĐẨY RA KHỎI SIDEBAR */}
        <AdminTopbar toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        {/* TOÀN BỘ NỘI DUNG DASHBOARD */}
        <div className={styles.container}>
          {loading ? (
            <div className={styles.adminDashboardLoading}>
              <div className={styles.adminDashboardLoader}>Đang tải Dashboard...</div>
            </div>
          ) : (
            <>
              {/* HEADER + NOTIFICATION BELL */}
              <header className={styles.pageHeader}>
                <div className={styles.pageHeaderContent}>
                  <h1 className={styles.pageHeaderTitle}>
                    <TrendingUp className={styles.pageHeaderIcon} />
                    Admin Dashboard
                  </h1>
                  <p className={styles.pageHeaderSubtitle}>Tổng quan hoạt động hệ thống CookHub</p>
                </div>

                {/* Notification Bell - siêu đẹp giữ nguyên */}

              </header>

              {/* 1. Stats Grid (4 ô lớn) */}
              <section className={styles.statsGrid}>
                <StatCard
                  icon={Users}
                  value={stats?.totalUsers ?? 0}
                  label="Tổng người dùng"
                  change={kpi ? `+${kpi.newUsersToday} hôm nay` : ''}
                  changeType="positive"
                  variant="users"
                />
                <StatCard
                  icon={Utensils}
                  value={stats?.totalApprovedRecipes ?? 0}
                  label="Tổng công thức"
                  change={kpi ? `+${kpi.newRecipesToday} hôm nay` : ''}
                  changeType="positive"
                  variant="recipes"
                />
                <StatCard
                  icon={Flag}
                  value={stats?.pendingReports ?? 0}
                  label="Báo cáo đang xử lý"
                  change={kpi ? `+${kpi.newReportsToday} mới hôm nay` : ''}
                  changeType="negative"
                  variant="reports"
                />
               <StatCard
  icon={Heart}
  value={stats?.totalFavorites ?? 0}
  label="Tổng lượt yêu thích"
  change={stats?.favoritesGrowthPercentage ?? "+0%"}
  changeType={
    stats?.favoritesGrowthPercentage?.startsWith('+') && stats?.favoritesGrowthPercentage !== "+0%"
      ? 'positive'
      : stats?.favoritesGrowthPercentage?.startsWith('-')
        ? 'negative'
        : undefined
  }
  variant="revenue"
/>
              </section>

              {/* 2. Alerts */}


              {/* 3. Growth 14 days */}
            {/* ==================== THỐNG KÊ TÙY CHỈNH - NÂNG CẤP ==================== */}
<section className={styles.customStatsSection}>
  <div className={styles.customStatsHeader}>
    <h2 className={styles.sectionTitle}>
      <Activity className={styles.sectionIcon} />
      Thống kê tùy chỉnh
    </h2>
    
    <div className={styles.filterControls}>
      {/* Bộ lọc nhanh */}
      <div className={styles.quickFilters}>
        <button
          className={`${styles.filterBtn} ${timeRangeType === 'day' ? styles.filterBtnActive : ''}`}
          onClick={() => handleTimeRangeChange('day')}
        >
          7 ngày
        </button>
        <button
          className={`${styles.filterBtn} ${timeRangeType === 'week' ? styles.filterBtnActive : ''}`}
          onClick={() => handleTimeRangeChange('week')}
        >
          4 tuần
        </button>
        <button
          className={`${styles.filterBtn} ${timeRangeType === 'month' ? styles.filterBtnActive : ''}`}
          onClick={() => handleTimeRangeChange('month')}
        >
          6 tháng
        </button>
        <button
          className={`${styles.filterBtn} ${timeRangeType === 'year' ? styles.filterBtnActive : ''}`}
          onClick={() => handleTimeRangeChange('year')}
        >
          2 năm
        </button>
        <button
          className={`${styles.filterBtn} ${timeRangeType === 'custom' ? styles.filterBtnActive : ''}`}
          onClick={() => handleTimeRangeChange('custom')}
        >
          Tùy chỉnh
        </button>
      </div>

      {/* Chọn ngày cụ thể (chỉ hiện khi chọn "Tùy chỉnh") */}
      {timeRangeType === 'custom' && (
        <div className={styles.dateControls}>
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            className={styles.dateInput}
          />
          <span className={styles.dateArrow}>→</span>
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            className={styles.dateInput}
          />
          <button 
            onClick={loadCustomStats} 
            className={styles.refreshBtn}
            disabled={customLoading}
          >
            {customLoading ? '⏳' : '🔄'}
          </button>
        </div>
      )}
    </div>
  </div>

  {customLoading ? (
    <div className={styles.chartLoading}>
      <div className={styles.spinner}></div>
      <p>Đang tải dữ liệu thống kê...</p>
    </div>
  ) : customStats ? (
    <div className={styles.customChartsGrid}>
  <ChartCard title="Tăng trưởng Người dùng & Công thức">
  <Line
    data={{
      // SORT ĐÚNG THEO NGÀY THẬT → ĐẸP NHƯ GOOGLE ANALYTICS!
      labels: customStats.userGrowth
        .slice()
        .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
        .map(x => x.date),

      datasets: [
        {
          label: 'Người dùng mới',
          data: customStats.userGrowth
            .slice()
            .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
            .map(x => x.count),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Công thức mới',
          data: customStats.recipeGrowth
            .slice()
            .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
            .map(x => x.count),
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          fill: true,
          tension: 0.4,
        }
      ]
    }}
    options={chartOptions}
  />
</ChartCard>

{/* 2. Báo cáo theo loại */}
<ChartCard title="Báo cáo theo loại">
  <Bar
    data={{
      labels: customStats.reportsByType
        .slice()
        .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
        .map(x => x.date),
      datasets: [
        { label: 'Người dùng', data: customStats.reportsByType.slice().sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime()).map(x => x.userReports), backgroundColor: '#f59e0b' },
        { label: 'Công thức', data: customStats.reportsByType.slice().sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime()).map(x => x.recipeReports), backgroundColor: '#ef4444' },
        { label: 'Bình luận', data: customStats.reportsByType.slice().sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime()).map(x => x.commentReports), backgroundColor: '#8b5cf6' }
      ]
    }}
    options={groupedBarOptions}
  />
</ChartCard>

{/* 3. Duyệt công thức */}
{/* 3. Duyệt công thức – ĐÃ CÓ PENDING */}
<ChartCard title="Duyệt công thức">
  <Bar
    data={{
      labels: customStats.recipeApprovals.map(x => x.date),
      datasets: [
        { label: 'Đã duyệt', data: customStats.recipeApprovals.map(x => x.approved), backgroundColor: '#10b981' },
        { label: 'Từ chối', data: customStats.recipeApprovals.map(x => x.rejected), backgroundColor: '#ef4444' },
        { label: 'Đang chờ duyệt', data: customStats.recipeApprovals.map(x => x.pending), backgroundColor: '#f59e0b' } // ĐÃ THÊM CỘT PENDING!
      ]
    }}
    options={groupedBarOptions}
  />
</ChartCard>
<ChartCard title="Trạng thái xử lý báo cáo (Pending / Reviewing / Resolved / Rejected)">
  <Bar
    data={{
      labels: customStats?.reportStatusByMonth
        ?.slice()
        .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
        .map(x => x.date) || [],
      datasets: [
        { label: 'Pending', data: customStats?.reportStatusByMonth?.map(x => x.pending) || [], backgroundColor: '#fbbf24' },
        { label: 'Reviewing', data: customStats?.reportStatusByMonth?.map(x => x.reviewing) || [], backgroundColor: '#3b82f6' },
        { label: 'Resolved', data: customStats?.reportStatusByMonth?.map(x => x.resolved) || [], backgroundColor: '#10b981' },
        { label: 'Rejected', data: customStats?.reportStatusByMonth?.map(x => x.rejected) || [], backgroundColor: '#ef4444' }
      ]
    }}
    options={groupedBarOptions}
  />
</ChartCard>
    </div>
  ) : (
    <div className={styles.noData}>
      <p>📊 Chưa có dữ liệu trong khoảng thời gian này</p>
    </div>
  )}
</section>

              {/* 4-6. Tabs: Latest Recipes / Latest Users / Top Chefs */}
              <section className={styles.tabsSection}>
                <div className={styles.tabsHeader}>
                  <button
                    className={`${styles.tabBtn} ${activeTab === 'recipes' ? styles.tabBtnActive : ''}`}
                    onClick={() => setActiveTab('recipes')}
                  >
                    Công thức mới đăng
                  </button>
                  <button
                    className={`${styles.tabBtn} ${activeTab === 'users' ? styles.tabBtnActive : ''}`}
                    onClick={() => setActiveTab('users')}
                  >
                    Người dùng mới
                  </button>
                  <button
                    className={`${styles.tabBtn} ${activeTab === 'chefs' ? styles.tabBtnActive : ''}`}
                    onClick={() => setActiveTab('chefs')}
                  >
                    Top đầu bếp 30 ngày
                  </button>
                </div>

                <div className={styles.tabsBody}>
                  {activeTab === 'recipes' && (
                    <TableCard title="">
                      {latestRecipes.map(recipe => (
                        <div key={recipe.id} className={styles.tableRow}>
                          <div className={styles.tableRowContent}>
                            <div className={styles.tableRowName}>{recipe.title}</div>
                            <div className={styles.tableRowTime}>
                              @{recipe.authorUsername} • {formatTimeAgo(recipe.createdAt)} • {recipe.status}
                            </div>
                          </div>
                          <button onClick={() => openModal('recipe', recipe)} className={styles.tableRowAction}>
                            Xem chi tiết
                          </button>
                        </div>
                      ))}
                    </TableCard>
                  )}

                  {activeTab === 'users' && (
                    <TableCard title="">
                      {latestUsers.map(user => (
                        <div key={user.id} className={styles.tableRow}>
                          <div className={styles.tableRowContent}>
                            <div className={styles.tableRowName}>{user.fullName} (@{user.username})</div>
                            <div className={styles.tableRowTime}>
                              {formatTimeAgo(user.createdAt)} • {user.status}
                            </div>
                          </div>
                          <button onClick={() => openModal('user', user)} className={styles.tableRowAction}>
                            Xem hồ sơ
                          </button>
                        </div>
                      ))}
                    </TableCard>
                  )}

                  {activeTab === 'chefs' && (
                    <TableCard title="">
                      {topChefs.map((chef, idx) => (
                        <div key={chef.userId} className={styles.chefRow}>
                          <div className={styles.chefRowRank}>#{idx + 1}</div>
                          <div className={styles.chefRowAvatar}>
  {chef.avatarUrl ? (
    <img 
      src={getImageUrl(chef.avatarUrl)} 
      alt={chef.fullName}
      onError={(e) => {
        e.currentTarget.style.display = 'none';
        e.currentTarget.nextElementSibling?.classList.remove('hidden');
      }}
    />
  ) : null}
  
  {/* Hiển thị chữ cái đầu nếu không có ảnh */}
  <div className={chef.avatarUrl ? 'hidden' : ''}>
    {chef.username[0].toUpperCase()}
  </div>
</div>
                          <div className={styles.chefRowInfo}>
                            <div className={styles.chefRowName}>{chef.fullName}</div>
                            <div className={styles.chefRowStats}>
                              {chef.recipeCount} món • {chef.favoriteCount} lượt thích
                            </div>
                          </div>
                          <div className={styles.chefRowLevel}>{chef.level}</div>
                        </div>
                      ))}
                    </TableCard>
                  )}
                </div>
              </section>

            

              {/* 9-10. Top Recipes & Top Reported Users */}
              <section className={styles.recentGrid}>
                <TableCard title="Top công thức hot 30 ngày">
                  {topRecipes.map((recipe, idx) => (
                    <div key={recipe.id} className={styles.tableRow}>
                      <div className={styles.tableRowContent}>
                        <div className={styles.tableRowName}>
                          #{idx + 1} {recipe.title}
                        </div>
                        <div className={styles.tableRowTime}>
                          {recipe.likeCount} likes • {recipe.reportCount} reports • @{recipe.authorUsername}
                        </div>
                      </div>
                      <button onClick={() => openModal('recipe', recipe)} className={styles.tableRowAction}>
                        Xem chi tiết
                      </button>
                    </div>
                  ))}
                </TableCard>

                <TableCard title="Top người bị báo cáo nhiều nhất">
                  {topReportedUsers.map((user, idx) => (
                    <div key={user.userId} className={styles.tableRow}>
                      <div className={styles.tableRowContent}>
                        <div className={styles.tableRowName}>
                          #{idx + 1} {user.fullName} (@{user.username})
                        </div>
                        <div className={styles.tableRowTime}>
                          {user.reportCount} báo cáo • {user.status}
                        </div>
                      </div>
                      <button onClick={() => openModal('user', user)} className={styles.tableRowAction}>
                        Xem hồ sơ
                      </button>
                    </div>
                  ))}
                </TableCard>
              </section>

              {kpi && (
                <section className={styles.kpiSection}>
                  <h3 className={styles.kpiTitle}>
                    <Activity /> Chỉ số KPI hôm nay
                  </h3>
                  <div className={styles.kpiGrid}>
                    <div className={styles.kpiCard}>
                      <div className={styles.kpiLabel}>Tổng người dùng</div>
                      <div className={styles.kpiValue}>{kpi.totalUsers.toLocaleString()}</div>
                      <div className={styles.kpiSub}>Hoạt động: {kpi.activeUsers}</div>
                    </div>
                    <div className={styles.kpiCard}>
                      <div className={styles.kpiLabel}>Người dùng mới</div>
                      <div className={styles.kpiValue}>+{kpi.newUsersToday}</div>
                      <div className={styles.kpiSub}>Hôm nay</div>
                    </div>
                    <div className={styles.kpiCard}>
                      <div className={styles.kpiLabel}>Công thức đã duyệt</div>
                      <div className={styles.kpiValue}>{kpi.approvedRecipes.toLocaleString()}</div>
                      <div className={styles.kpiSub}>Chờ duyệt: {kpi.pendingRecipes}</div>
                    </div>
                    <div className={styles.kpiCard}>
                      <div className={styles.kpiLabel}>Công thức mới</div>
                      <div className={styles.kpiValue}>+{kpi.newRecipesToday}</div>
                      <div className={styles.kpiSub}>Hôm nay</div>
                    </div>
                    <div className={styles.kpiCard}>
                      <div className={styles.kpiLabel}>Báo cáo đang xử lý</div>
                      <div className={styles.kpiValue}>{kpi.pendingReports}</div>
                      <div className={styles.kpiSub}>Mới: +{kpi.newReportsToday}</div>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>



        {/* ==================== MODAL CHI TIẾT ĐẦY ĐỦ NHƯ API ==================== */}
        <DetailModal
          isOpen={modalOpen}
          onClose={closeModal}
          title={modalType === 'recipe' ? 'Chi tiết công thức' : 'Hồ sơ người dùng'}
        >
          {detailLoading && (
            <div className="text-center py-10">
              <div className={styles.spinner}>Đang tải chi tiết...</div>
            </div>
          )}

          {/* CHI TIẾT CÔNG THỨC */}
          {modalType === 'recipe' && detailData && !detailLoading && (
            <div className={styles.modalRecipeDetail}>
              <div className="text-center mb-6">
                {detailData.thumbnailUrl ? (
                  <img
                    src={getImageUrl(detailData.thumbnailUrl)}
                    alt={detailData.title}
                    className={styles.modalRecipeImage}
                  />
                ) : (
                  <div className={styles.modalRecipePlaceholder}>Ảnh món ăn</div>
                )}
                <h3 className="text-2xl font-bold mt-4">{detailData.title}</h3>
                <p className="text-gray-600">bởi <strong>{detailData.authorName || 'Ẩn danh'}</strong></p>
              </div>

              <div className={styles.modalInfoGrid}>
                <div><strong>Quốc gia:</strong> {detailData.countryName || 'Chưa xác định'}</div>
                <div><strong>Thời gian nấu:</strong> {detailData.cookingTime} phút</div>
                <div><strong>Khẩu phần:</strong> {detailData.servingSize} người</div>
                <div><strong>Độ khó:</strong> <span className={styles.difficultyBadge}>{detailData.difficulty}</span></div>
                <div><strong>Trạng thái:</strong> <span className={styles.statusBadge}>{detailData.status}</span></div>
                <div><strong>Ngày đăng:</strong> {format(new Date(detailData.createdAt), 'dd/MM/yyyy HH:mm')}</div>
              </div>

              <div className="mt-8 text-center">
                <NavLink
                  to={`/admin/recipes?detail=${detailData.id}`}
                  onClick={closeModal}
                  className={styles.btnPrimary}
                  style={{ backgroundColor: '#dc2626', display: 'inline-block', textAlign: 'center' }}
                >
                  Xem chi tiết đầy đủ (Admin)
                </NavLink>
              </div>
            </div>
          )}

          {/* CHI TIẾT NGƯỜI DÙNG */}
          {modalType === 'user' && detailData && !detailLoading && (
            <div className={styles.modalUserDetail}>
              <div className="text-center mb-8">
                {/* CHI TIẾT NGƯỜI DÙNG – SỬA DÒNG IMG */}
<div className={styles.modalBigAvatar}>
  {detailData.avatarUrl ? (
    <img 
      src={getImageUrl(detailData.avatarUrl)}  // ĐÃ SỬA Ở ĐÂY
      alt={detailData.fullName || detailData.username}
      onError={(e) => {
        e.currentTarget.style.display = 'none';
        e.currentTarget.nextElementSibling?.classList.remove('hidden');
      }}
    />
  ) : null}
  
  {/* Hiển thị chữ cái đầu nếu không có ảnh */}
  <div className={!detailData.avatarUrl ? '' : 'hidden'}>
    {(detailData.fullName || detailData.username)[0].toUpperCase()}
  </div>
</div>
                <h3 className="text-2xl font-bold mt-4">{detailData.fullName}</h3>
                <p className="text-xl text-gray-600">@{detailData.username}</p>
                <p className="text-sm text-gray-500 mt-2">{detailData.email}</p>
              </div>

              <div className={styles.modalInfoGrid}>
                <div><strong>Level:</strong> {detailData.level || 'NEW'}</div>
                <div><strong>Trust Score:</strong> {detailData.trustScore ?? 0}</div>
                <div><strong>Số công thức:</strong> {detailData.recipesCount}</div>
                <div><strong>Người theo dõi:</strong> {detailData.followersCount}</div>
                <div><strong>Đang theo dõi:</strong> {detailData.followingCount}</div>
                <div><strong>Trạng thái:</strong> <span className={styles.statusBadge}>{detailData.status}</span></div>
                <div><strong>Tham gia:</strong> {format(new Date(detailData.createdAt), 'dd/MM/yyyy')}</div>
                <div><strong>Vai trò:</strong> {detailData.roleName || 'USER'}</div>
              </div>

              <div className="mt-8 text-center">
                <button
                  onClick={() => {
                    closeModal();
                    navigate(`/admin/users?user=${detailData.id}`);
                  }}
                  className={styles.btnPrimary}
                  style={{ backgroundColor: '#3b82f6' }}
                >
                  Xem hồ sơ chi tiết (Admin)
                </button>
              </div>
            </div>
          )}
        </DetailModal>

      </div>
    </div>
  );
}
