// src/pages/admin/AdminRecipes.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { apiClient } from '../../services/apiClient';
import styles from '../../styles/admin/AdminRecipes.module.scss';
import { useLocation, useNavigate } from 'react-router-dom';
// ← DÁN THAY THẾ TOÀN BỘ INTERFACE Recipe TẠI ĐÂY
interface Recipe {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  authorUsername: string;
  authorId: number;
  authorName?: string;
  countryId?: number;
  countryName?: string;
  cookingTime?: number;
  servingSize?: number;
  difficulty?: string;
  status: string;
  createdAt: string;
  updatedAt?: string | null;
  approvedAt?: string | null;

  likeCount: number;
  commentCount: number;
  reportCount: number;

  categories?: Array<{ id: number; name: string }>;
  tags?: Array<{ id: number; name: string }>;

  ingredients?: Array<{
    id: number;
    name: string;
    quantity?: string;
    unit?: string;
    displayOrder?: number;
  }>;

  steps?: Array<{
    id: number;
    stepNumber: number;
    title?: string;
    description?: string;
    estimatedTime?: number;
    images: Array<{
      id: number;
      imageUrl: string;
      caption?: string;
      displayOrder?: number;
    }>;
  }>;

  images?: Array<{
    id: number;
    imageUrl: string;
    isCover?: boolean;
    displayOrder?: number;
  }>;

  videos?: Array<{
    id: number;
    videoUrl: string;
    description?: string;
  }>;
}

interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export default function AdminRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // ✅ DI CHUYỂN debouncedSearch LÊN ĐÂY (trước handleHardDelete)
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeQuickDate, setActiveQuickDate] = useState<string>('');
  const [deleteRecipe, setDeleteRecipe] = useState<Recipe | null>(null);

  const [pendingCount, setPendingCount] = useState(0);
  const previousPendingCount = useRef(0);
  const pageSize = 10;

  // Modal states
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [rejectRecipe, setRejectRecipe] = useState<Recipe | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const location = useLocation();
  const navigate = useNavigate();

  const openDeleteModal = useCallback((recipe: Recipe) => {
    setDeleteRecipe(recipe);
  }, []);

  const handleHardDelete = useCallback(async () => {
  if (!deleteRecipe) return;
  
  try {
    await apiClient.post(`/api/recipes/admin/${deleteRecipe.id}/deleteRecipe`, {});
    toast.success('Đã xóa vĩnh viễn công thức!');
    setDeleteRecipe(null);
    
    // Refresh danh sách
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (statusFilter) params.append('status', statusFilter.toUpperCase());
    if (startDate) params.append('fromDate', startDate);
    if (endDate) params.append('toDate', endDate);
    
    const res = await apiClient.get(`/api/recipes/admin?${params.toString()}`);
    if (res.status === 200 && res.data) {
      setRecipes(res.data.data || []);
      setTotal(res.data.total || 0);
    }
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Lỗi xóa công thức');
  }
}, [deleteRecipe, page, pageSize, debouncedSearch, statusFilter, startDate, endDate]);


  // ✅ FIX 1: Memoize getImageUrl
 const getImageUrl = useCallback((path?: string, size: number = 60): string => {
  if (!path || path.trim() === '') {
    return `https://via.placeholder.com/${size}`;
  }

  const url = path.trim();

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    const cleanPath = url.startsWith('/') ? url : '/' + url;
    return `https://localhost:7060${cleanPath}`;
  }

  if (!url.includes('/')) {
    return `https://localhost:7060/uploads/recipes/${url}`;
  }

  if (url.startsWith('/')) {
    return `https://localhost:7060${url}`;
  }

  return `https://localhost:7060/${url}`;
}, []);
  // ✅ FIX 2: Debounce search (300ms)
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // ✅ FIX 3: Fetch recipes với debounced search
  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
      });

      if (debouncedSearch) params.append('search', debouncedSearch);
      // GỬI status LUÔN KỂ CẢ KHI LÀ 'all'
if (statusFilter) {
  params.append('status', statusFilter.toUpperCase()); // → 'ALL', 'PENDING', 'APPROVED', 'REJECTED'
}
      if (startDate) params.append('fromDate', startDate);
      if (endDate) params.append('toDate', endDate);

      const endpoint = `/api/recipes/admin?${params.toString()}`;
      const res = await apiClient.get(endpoint);
      
      
      if (res.status === 200 && res.data) {
        setRecipes(res.data.data || []);
        setTotal(res.data.total || 0);
      } else {
        toast.error('Lỗi tải dữ liệu');
        setRecipes([]);
        setTotal(0);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Lỗi kết nối server');
      setRecipes([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, startDate, endDate]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);



const fetchPendingCount = useCallback(async () => {
  try {
    const res = await apiClient.get('/api/recipes/admin', {
      params: {
        status: 'PENDING',
        page: 1,
        pageSize: 1
      }
    });

    if (res.status === 200 && res.data?.total !== undefined) {
      const newCount = res.data.total;

      // NẾU TĂNG SỐ LƯỢNG → CÓ CÔNG THỨC MỚI
      if (newCount > previousPendingCount.current && previousPendingCount.current > 0) {
        // ÂM THANH + TOAST
        const audio = new Audio('/sounds/notification.mp3');
        audio.volume = 0.8;
        audio.play().catch(() => {});

        toast.success(`Có công thức mới chờ duyệt!`, {
          duration: 7000,
          icon: 'New Recipe',
          style: {
            background: '#10b981',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '16px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(16, 185, 129, 0.4)',
          },
        });

        // ĐÂY LÀ DÒNG THẦN THÁNH – TỰ ĐỘNG REFRESH BẢNG NẾU ĐANG Ở TAB "Chờ duyệt"
        if (statusFilter === 'pending') {
          fetchRecipes(); // ← DÒNG NÀY LÀM MỌI THỨ THAY ĐỔI!!!
        }
      }

      previousPendingCount.current = newCount;
      setPendingCount(newCount);
    }
  } catch (err) {
    // Im lặng
  }
}, [statusFilter]); // ← QUAN TRỌNG: thêm statusFilter vào dependency


useEffect(() => {
    // Lần đầu load
    fetchPendingCount();

    // Cứ 8 giây check 1 lần
    const interval = setInterval(() => {
      fetchPendingCount();
    }, 8000);

    return () => clearInterval(interval);
  }, [fetchPendingCount]);

  // ✅ FIX 4: Reset page khi filter thay đổi (không cần debounce cho filters)
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, startDate, endDate]);



    // AUTO OPEN DETAIL KHI CÓ ?detail=ID TRONG URL (từ Dashboard chuyển qua)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const detailId = params.get('detail');

    if (detailId && !selectedRecipe) {
      const id = parseInt(detailId);
      if (!isNaN(id)) {
        // 1. Tìm trong danh sách hiện tại trước (nhanh hơn)
        const existing = recipes.find(r => r.id === id);
        if (existing) {
          handleViewDetail(existing);
        } else {
          // 2. Nếu không có trong danh sách hiện tại → fetch riêng
          const fetchAndOpen = async () => {
            try {
              setLoading(true);
              const res = await apiClient.get<Recipe>(`/api/recipes/admin/${id}`);
              if (res.status === 200 && res.data) {
                setSelectedRecipe(res.data);
                toast.success('Đã mở chi tiết công thức từ Dashboard');
              }
            } catch (err: any) {
              toast.error('Không tìm thấy công thức này');
              console.error(err);
            } finally {
              setLoading(false);
            }
          };
          fetchAndOpen();
        }

        // Xóa param ?detail=xx khỏi URL để sạch sẽ
        navigate('/admin/recipes', { replace: true });
      }
    }
  }, [location.search, recipes, selectedRecipe, navigate]);


  
  const totalPages = Math.ceil(total / pageSize);





const formatDateTime = useCallback((dateStr: any): string => {
    if (!dateStr) return 'Không rõ';

    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
      console.warn('formatDateTime: Không parse được →', dateStr);
      return 'Không rõ';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  }, []);


  // ✅ FIX 5: Memoize helper functions
  const formatDateString = useCallback((d: Date): string => {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }, []);

  const setQuickDate = useCallback((type: string) => {
    setActiveQuickDate(type);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = now.getDate();

    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    let start = '';
    let end = '';

    switch (type) {
      case 'Hôm nay': {
        start = end = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
        break;
      }
      case 'Hôm qua': {
        const yesterday = new Date(year, month, date - 1);
        const y = yesterday.getFullYear();
        const m = yesterday.getMonth() + 1;
        const d = yesterday.getDate();
        start = end = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        break;
      }
      case 'Tuần này': {
        const weekStart = new Date(year, month, date + mondayOffset);
        const weekEnd = new Date(year, month, date + mondayOffset + 6);
        start = formatDateString(weekStart);
        end = formatDateString(weekEnd);
        break;
      }
      case 'Tháng này': {
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        start = formatDateString(monthStart);
        end = formatDateString(monthEnd);
        break;
      }
      case 'Năm nay': {
        start = `${year}-01-01`;
        end = `${year}-12-31`;
        break;
      }
    }

    setStartDate(start);
    setEndDate(end);
    setPage(1);
  }, [formatDateString]);

  const clearDateFilter = useCallback(() => {
    setStartDate('');
    setEndDate('');
    setActiveQuickDate('');
    setPage(1);
  }, []);

  // ✅ FIX 6: Memoize format functions
   const formatDate = useCallback((dateStr: any): string => {
    if (!dateStr || dateStr === 'undefined' || dateStr === 'null') {
      return 'Không rõ';
    }

    const cleanStr = String(dateStr).trim();
    if (!cleanStr) return 'Không rõ';

    // ĐẶT CÁI NÀY LÊN ĐẦU – ĂN ĐƯỢC TẤT CẢ!!!
    const date = new Date(cleanStr);

    // Kiểm tra xem có parse được không
    if (isNaN(date.getTime())) {
      console.warn('formatDate: Không parse được →', cleanStr);
      return 'Không rõ';
    }

    // ĐÚNG RỒI – FORMAT RA NGÀY THÁNG VIỆT NAM
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }, []);


  const formatRelativeTime = useCallback((dateStr: string): string => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Không rõ';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hôm nay';
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày trước`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`;

    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }, []);

  const getStatusBadge = useCallback((status: string) => {
    const map = {
      PENDING: { text: 'Chờ duyệt', class: styles.statusPending },
      APPROVED: { text: 'Đã duyệt', class: styles.statusApproved },
      REJECTED: { text: 'Bị từ chối', class: styles.statusRejected }
    };
    return map[status as keyof typeof map] || map.PENDING;
  }, []);

  const getInitials = useCallback((name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  }, []);

  // ✅ FIX 7: Memoize action handlers
  const handleApprove = useCallback(async (id: number) => {
    if (!confirm('Duyệt công thức này?')) return;
    try {
      await apiClient.post(`/api/recipes/admin/${id}/approve`, {});
      toast.success('Đã duyệt công thức!');
      fetchRecipes();

    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi duyệt công thức');
    }
  }, [fetchRecipes]);

  const openRejectModal = useCallback((recipe: Recipe) => {
    setRejectRecipe(recipe);
    setRejectReason('');
  }, []);

  const handleReject = useCallback(async () => {
    if (!rejectRecipe) return;
    if (!rejectReason.trim()) {
      toast.error('Phải nhập lý do từ chối!');
      return;
    }

    try {
      await apiClient.post(`/api/recipes/admin/${rejectRecipe.id}/reject`, { reason: rejectReason });
      toast.success('Đã từ chối công thức!');
      setRejectRecipe(null);
      setRejectReason('');
      fetchRecipes();

    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Lỗi từ chối');
    }
  }, [rejectRecipe, rejectReason, fetchRecipes]);

  const handleViewDetail = useCallback(async (recipe: Recipe) => {
    try {
      setLoading(true);
      const res = await apiClient.get<Recipe>(`/api/recipes/admin/${recipe.id}`);

      if (res.status === 200 && res.data) {
        setSelectedRecipe(res.data);
      } else {
        toast.error('Không tải được chi tiết công thức');
      }
    } catch (err: any) {
      toast.error('Lỗi kết nối server');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  

  // ✅ FIX 8: Memoize input handlers
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  }, []);

  const handleStatusFilterChange = useCallback((status: 'all' | 'pending' | 'approved' | 'rejected') => {
    setStatusFilter(status);
  }, []);

  const handleStartDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setStartDate(e.target.value);
    setActiveQuickDate('');
  }, []);

  const handleEndDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEndDate(e.target.value);
    setActiveQuickDate('');
  }, []);

  if (loading) {
    return (
      <div className={styles.loadingOverlay}>
        <div className={styles.loadingSpinner}></div>
      </div>
    );
  }

  return (
    <div className={styles.mainWrapper}>
      <div className={styles.container}>
        {/* Page Title */}
               {/* Page Title */}
        <h1 className={styles.pageTitle}>
          <i className="fa-solid fa-utensils"></i> Quản Lý Công Thức
        </h1>
        <p className={styles.pageSubtitle}>Duyệt và quản lý các công thức nấu ăn trên hệ thống</p>

       
        {/* Filter Bar */}
        <div className={styles.filterBar}>
          <div className={styles.filterRow}>
            <div className={styles.searchInput}>
              <i className="fa-solid fa-search"></i>
              <input
                type="text"
                placeholder="Tìm kiếm theo tên công thức, tác giả..."
                value={search}
                onChange={handleSearchChange}
              />
            </div>

            <div className={styles.roleTabs}>
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  type="button"
                  key={status}
                  onClick={() => handleStatusFilterChange(status)}
                  className={`${styles.roleTab} ${statusFilter === status ? styles.active : ''}`}
                >
                  {status === 'all' && <><i className="fa-solid fa-list"></i> Tất cả</>}
                  {status === 'pending' && <><i className="fa-solid fa-clock"></i> Chờ duyệt</>}
                  {status === 'approved' && <><i className="fa-solid fa-check-circle"></i> Đã duyệt</>}
                  {status === 'rejected' && <><i className="fa-solid fa-ban"></i> Bị từ chối</>}
                </button>
              ))}
            </div>
          </div>

          {/* Date Filter */}
          <div className={styles.dateFilterRow}>
            <div className={styles.dateFilter}>
              <i className="fa-solid fa-calendar-days"></i>
              <div className={styles.dateInputGroup}>
                <input
                  type="date"
                  id="startDate"
                  value={startDate}
                  onChange={handleStartDateChange}
                />
                <label htmlFor="startDate" className={styles.dateLabel}>Từ ngày</label>
              </div>
              <span className={styles.dateSeparator}>→</span>
              <div className={styles.dateInputGroup}>
                <input
                  type="date"
                  id="endDate"
                  value={endDate}
                  onChange={handleEndDateChange}
                />
                <label htmlFor="endDate" className={styles.dateLabel}>Đến ngày</label>
              </div>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={clearDateFilter}
                  className={styles.dateClear}
                  title="Xóa bộ lọc ngày"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>

            <div className={styles.quickDateFilters}>
              {['Hôm nay', 'Hôm qua', 'Tuần này', 'Tháng này', 'Năm nay'].map((label) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => setQuickDate(label)}
                  className={`${styles.quickDateBtn} ${activeQuickDate === label ? styles.active : ''}`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={clearDateFilter}
                className={`${styles.quickDateBtn} ${styles.resetFilter}`}
              >
                <i className="fa-solid fa-rotate-left"></i> Bỏ lọc
              </button>
            </div>
          </div>
        </div>

        {/* Recipes Table */}
        <div className={styles.tableContainer}>
          <div className={styles.tableHeader}>
            <div>Hình</div>
            <div>Tên công thức</div>
            <div>Tác giả</div>
            <div>Thống kê</div>
            <div>Ngày tạo</div>
            <div>Trạng thái</div>
            <div>Hành động</div>
          </div>

          <div className={styles.tableBody}>
            {recipes.length === 0 ? (
              <div className={styles.noRecipes}>
                <i className="fa-solid fa-utensils"></i>
                <p>Không tìm thấy công thức nào.</p>
              </div>
            ) : (
              recipes.map((recipe) => {
                const statusBadge = getStatusBadge(recipe.status);
                const isPending = recipe.status === 'PENDING';

                return (
                  <div key={recipe.id} className={styles.tableRow}>
                    <div className={styles.recipeThumb}>
                      <img 
                        src={getImageUrl(recipe.thumbnailUrl, 60)} 
                        alt={recipe.title}
                      />
                    </div>
                    
                    <div className={styles.recipeInfo}>
                      <div className={styles.recipeName}>{recipe.title}</div>
                      <div className={styles.recipeDesc}>
                        {recipe.description?.substring(0, 50)}
                      </div>
                    </div>
                    
                    <div className={styles.recipeAuthor}>@{recipe.authorUsername}</div>
                    
                    <div className={styles.recipeStats}>
                      <span><i className="fa-solid fa-heart"></i> {recipe.likeCount}</span>
                      <span><i className="fa-solid fa-comment"></i> {recipe.commentCount}</span>
                    </div>
                    
                    <div className={styles.recipeDate}>
                      {formatRelativeTime(recipe.createdAt)}
                    </div>
                    
                    <div>
                      <span className={`${styles.recipeStatus} ${statusBadge.class}`}>
                        {statusBadge.text}
                      </span>
                    </div>
                    
                    <div className={styles.recipeActions}>
  <button
    type="button"
    onClick={() => handleViewDetail(recipe)}
    className={`${styles.btnAction} ${styles.btnView}`}
    title="Xem chi tiết"
  >
    <i className="fa-solid fa-eye"></i>
  </button>
  
 {/* Nút duyệt & từ chối chỉ hiện khi PENDING */}
{recipe.status === 'PENDING' && (
  <>
    <button
      type="button"
      onClick={() => handleApprove(recipe.id)}
      className={`${styles.btnAction} ${styles.btnApprove}`}
      title="Duyệt"
    >
      <i className="fa-solid fa-check"></i>
    </button>
    <button
      type="button"
      onClick={() => openRejectModal(recipe)}
      className={`${styles.btnAction} ${styles.btnReject}`}
      title="Từ chối"
    >
      <i className="fa-solid fa-xmark"></i>
    </button>
  </>
)}

{/* Nút "Từ chối khẩn cấp" – hiện khi đã APPROVED */}
{recipe.status === 'APPROVED' && (
  <button
    type="button"
    onClick={() => openRejectModal(recipe)}
    className={`${styles.btnAction} ${styles.btnReject} ${styles.btnEmergency}`}
    title="Từ chối khẩn cấp (đã duyệt)"
  >
    <i className="fa-solid fa-exclamation-triangle"></i>
  </button>
)}
  
  {/* NÚT XÓA CỨNG - HIỂN THỊ CHO TẤT CẢ TRẠNG THÁI */}
  <button
    type="button"
    onClick={() => openDeleteModal(recipe)}
    className={`${styles.btnAction} ${styles.btnDelete}`}
    title="Xóa vĩnh viễn"
  >
    <i className="fa-solid fa-trash-can"></i>
  </button>
</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.paginationContainer}>
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className={styles.pageBtn}
            >
              <i className="fa-solid fa-chevron-left"></i>
            </button>

            {(() => {
              const startPage = Math.max(1, page - 2);
              const endPage = Math.min(totalPages, page + 2);
              const pages = [];

              if (startPage > 1) {
                pages.push(
                  <button 
                    type="button" 
                    key={1} 
                    onClick={() => setPage(1)} 
                    className={styles.pageBtn}
                  >
                    1
                  </button>
                );
                if (startPage > 2) {
                  pages.push(<span key="dots1" className={styles.pageDots}>...</span>);
                }
              }

              for (let i = startPage; i <= endPage; i++) {
                pages.push(
                  <button
                    type="button"
                    key={i}
                    onClick={() => setPage(i)}
                    className={`${styles.pageBtn} ${page === i ? styles.active : ''}`}
                  >
                    {i}
                  </button>
                );
              }

              if (endPage < totalPages) {
                if (endPage < totalPages - 1) {
                  pages.push(<span key="dots2" className={styles.pageDots}>...</span>);
                }
                pages.push(
                  <button 
                    type="button" 
                    key={totalPages} 
                    onClick={() => setPage(totalPages)} 
                    className={styles.pageBtn}
                  >
                    {totalPages}
                  </button>
                );
              }

              return pages;
            })()}

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className={styles.pageBtn}
            >
              <i className="fa-solid fa-chevron-right"></i>
            </button>

            <span className={styles.pageInfo}>
              Trang {page} / {totalPages} ({total} công thức)
            </span>
          </div>
        )}
      </div>

      {/* Recipe Detail Modal */}
    {/* Recipe Detail Modal */}
{selectedRecipe && (
  <div className={`${styles.modal} ${styles.active}`} onClick={() => setSelectedRecipe(null)}>
    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setSelectedRecipe(null)} className={styles.modalClose}>
        <i className="fa-solid fa-xmark"></i>
      </button>
      
      {/* Header với thumbnail và thông tin cơ bản */}
      <div className={styles.modalHeader}>
        <div className={styles.modalThumbWrapper}>
          <img 
            className={styles.modalThumb} 
            src={getImageUrl(selectedRecipe.thumbnailUrl, 400)} 
            alt={selectedRecipe.title}
          />
        
        </div>
        
        <div className={styles.modalHeaderInfo}>
          <h2 className={styles.modalTitle}>{selectedRecipe.title}</h2>
          
          <div className={styles.modalAuthorInfo}>
            <div className={styles.authorAvatar}>
              {getInitials(selectedRecipe.authorUsername)}
            </div>
            <div>
              <div className={styles.authorName}>@{selectedRecipe.authorUsername}</div>
              <div className={styles.recipeDate}>
                <i className="fa-regular fa-clock"></i> {formatDateTime(selectedRecipe.createdAt)}
              </div>
            </div>
          </div>

          <div className={styles.modalStatsRow}>
            <div className={styles.statItem}>
              <i className="fa-solid fa-heart"></i>
              <span>{selectedRecipe.likeCount} lượt thích</span>
            </div>
            <div className={styles.statItem}>
              <i className="fa-solid fa-comment"></i>
              <span>{selectedRecipe.commentCount} bình luận</span>
            </div>
            {selectedRecipe.reportCount > 0 && (
              <div className={`${styles.statItem} ${styles.statWarning}`}>
                <i className="fa-solid fa-flag"></i>
                <span>{selectedRecipe.reportCount} báo cáo</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className={styles.modalBody}>
        
        {/* Thông tin chi tiết */}
        <div className={styles.infoGrid}>
          <div className={styles.infoCard}>
            <i className="fa-solid fa-clock"></i>
            <div>
              <div className={styles.infoLabel}>Thời gian nấu</div>
              <div className={styles.infoValue}>{selectedRecipe.cookingTime || 0} phút</div>
            </div>
          </div>
          
          <div className={styles.infoCard}>
            <i className="fa-solid fa-users"></i>
            <div>
              <div className={styles.infoLabel}>Khẩu phần</div>
              <div className={styles.infoValue}>{selectedRecipe.servingSize || 1} người</div>
            </div>
          </div>
          
          <div className={styles.infoCard}>
            <i className="fa-solid fa-signal"></i>
            <div>
              <div className={styles.infoLabel}>Độ khó</div>
              <div className={styles.infoValue}>{selectedRecipe.difficulty || 'Trung bình'}</div>
            </div>
          </div>
          
          {selectedRecipe.countryName && (
            <div className={styles.infoCard}>
              <i className="fa-solid fa-earth-americas"></i>
              <div>
                <div className={styles.infoLabel}>Ẩm thực</div>
                <div className={styles.infoValue}>{selectedRecipe.countryName}</div>
              </div>
            </div>
          )}
        </div>

        {/* Mô tả */}
        {selectedRecipe.description && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-align-left"></i> Mô tả
            </h3>
            <p className={styles.description}>{selectedRecipe.description}</p>
          </div>
        )}

        {/* Categories & Tags */}
        {((selectedRecipe.categories && selectedRecipe.categories.length > 0) || 
          (selectedRecipe.tags && selectedRecipe.tags.length > 0)) && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-tags"></i> Phân loại
            </h3>
            <div className={styles.tagsContainer}>
              {selectedRecipe.categories?.map((cat) => (
                <span key={cat.id} className={styles.tagCategory}>
                  {cat.name}
                </span>
              ))}
              {selectedRecipe.tags?.map((tag) => (
                <span key={tag.id} className={styles.tagNormal}>
                  #{tag.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Nguyên liệu */}
        {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-list-check"></i> Nguyên liệu ({selectedRecipe.ingredients.length})
            </h3>
            <div className={styles.ingredientsGrid}>
              {selectedRecipe.ingredients
                .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                .map((ing, idx) => (
                  <div key={idx} className={styles.ingredientItem}>
                    <i className="fa-solid fa-circle-check"></i>
                    <div>
                      <strong>{ing.name}</strong>
                      {(ing.quantity || ing.unit) && (
                        <span className={styles.ingredientAmount}>
                          {ing.quantity} {ing.unit || ''}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Các bước thực hiện */}
        {selectedRecipe.steps && selectedRecipe.steps.length > 0 && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-fire-burner"></i> Hướng dẫn thực hiện ({selectedRecipe.steps.length} bước)
            </h3>
            <div className={styles.stepsList}>
              {selectedRecipe.steps
                .sort((a, b) => a.stepNumber - b.stepNumber)
                .map((step, idx) => (
                  <div key={idx} className={styles.stepCard}>
                    <div className={styles.stepNumber}>{step.stepNumber}</div>
                    <div className={styles.stepContent}>
                      {step.title && <h4 className={styles.stepTitle}>{step.title}</h4>}
                      {step.description && <p className={styles.stepDesc}>{step.description}</p>}
                      {step.estimatedTime && (
                        <div className={styles.stepTime}>
                          <i className="fa-regular fa-clock"></i> {step.estimatedTime} phút
                        </div>
                      )}
                      
                      {step.images && step.images.length > 0 && (
                        <div className={styles.stepImagesGrid}>
                          {step.images
                            .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                            .map((img, imgIdx) => (
                              <div key={imgIdx} className={styles.stepImageWrapper}>
                                <img
                                  src={getImageUrl(img.imageUrl, 300)}
                                  alt={img.caption || `Bước ${step.stepNumber} - ảnh ${imgIdx + 1}`}
                                  className={styles.stepImage}
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.src = 'https://via.placeholder.com/300x200/f3f4f6/9ca3af?text=No+Image';
                                  }}
                                />
                                {img.caption && (
                                  <div className={styles.imageCaption}>{img.caption}</div>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Ảnh minh họa phụ */}
        {selectedRecipe.images && selectedRecipe.images.length > 0 && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-images"></i> Ảnh minh họa ({selectedRecipe.images.length})
            </h3>
            <div className={styles.imagesGrid}>
              {selectedRecipe.images
                .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                .map((img, idx) => (
                  <div key={idx} className={styles.imageItem}>
                    <img
                      src={getImageUrl(img.imageUrl, 300)}
                      alt={`Ảnh ${idx + 1}`}
                      className={styles.galleryImage}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/300x200/f3f4f6/9ca3af?text=No+Image';
                      }}
                    />
                    
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Video hướng dẫn */}
        {selectedRecipe.videos && selectedRecipe.videos.length > 0 && (
          <div className={styles.modalSection}>
            <h3 className={styles.sectionTitle}>
              <i className="fa-solid fa-video"></i> Video hướng dẫn ({selectedRecipe.videos.length})
            </h3>
            <div className={styles.videosGrid}>
              {selectedRecipe.videos.map((video, idx) => (
                <div key={idx} className={styles.videoCard}>
                  <video 
                    controls 
                    className={styles.recipeVideo}
                    preload="metadata"
                  >
                    <source src={getImageUrl(video.videoUrl)} type="video/mp4" />
                    Trình duyệt không hỗ trợ video.
                  </video>
                  {video.description && (
                    <p className={styles.videoCaption}>
                      <i className="fa-solid fa-circle-info"></i> {video.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

       {/* Thông tin phê duyệt / từ chối */}
<div className={styles.modalSection}>
  <h3 className={styles.sectionTitle}>
    <i className="fa-solid fa-gavel"></i> Lịch sử phê duyệt
  </h3>
  <div className={styles.approvalHistory}>
    {/* Nếu từng được duyệt (có approvedAt) */}
    {selectedRecipe.approvedAt && (
      <div className={styles.historyItem}>
        <i className="fa-solid fa-circle-check" style={{ color: '#10b981' }}></i>
        <span>
          <strong>Đã duyệt</strong> vào {formatDateTime(selectedRecipe.approvedAt)}
        </span>
      </div>
    )}

    {/* Nếu hiện tại là REJECTED → hiển thị thời gian từ chối (dùng updatedAt) */}
    {selectedRecipe.status === 'REJECTED' && selectedRecipe.updatedAt && (
      <div className={styles.historyItem} style={{ color: '#dc2626' }}>
        <i className="fa-solid fa-circle-xmark"></i>
        <span>
          <strong>Bị từ chối</strong> vào {formatDateTime(selectedRecipe.updatedAt)}
          {selectedRecipe.approvedAt && ' (thu hồi duyệt khẩn cấp)'}
        </span>
      </div>
    )}

    {/* Nếu là PENDING mà chưa có approvedAt → chỉ note trạng thái hiện tại */}
    {selectedRecipe.status === 'PENDING' && !selectedRecipe.approvedAt && (
      <div className={styles.historyItem} style={{ color: '#f59e0b' }}>
        <i className="fa-solid fa-clock"></i>
        <span>
          <strong>Đang chờ duyệt</strong> từ {formatDateTime(selectedRecipe.createdAt)}
        </span>
      </div>
    )}
  </div>
</div>
      </div>

      {/* Action buttons ở footer */}
      {selectedRecipe.status === 'PENDING' && (
        <div className={styles.modalFooter}>
          <button
            type="button"
            onClick={() => {
              setSelectedRecipe(null);
              openRejectModal(selectedRecipe);
            }}
            className={`${styles.modalActionBtn} ${styles.btnReject}`}
          >
            <i className="fa-solid fa-xmark"></i> Từ chối
          </button>
          <button
            type="button"
            onClick={() => {
              handleApprove(selectedRecipe.id);
              setSelectedRecipe(null);
            }}
            className={`${styles.modalActionBtn} ${styles.btnApprove}`}
          >
            <i className="fa-solid fa-check"></i> Duyệt công thức
          </button>
        </div>
      )}


 
    </div>
  </div>
)}

      {/* Reject Modal */}
      {rejectRecipe && (
        <div className={`${styles.modal} ${styles.active}`} onClick={() => setRejectRecipe(null)}>
          <div className={`${styles.modalContent} ${styles.rejectDialog}`} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setRejectRecipe(null)} className={styles.modalClose}>×</button>
            
            <div className={styles.confirmIcon}>
              <i className="fa-solid fa-circle-question"></i>
            </div>
            
            <h3 className={styles.confirmTitle}>Từ chối công thức</h3>
            <p className={styles.confirmMessage}>
  Bạn đang {rejectRecipe.status === 'APPROVED' ? 'THU HỒI DUYỆT (từ chối khẩn cấp)' : 'từ chối'} công thức:{' '}
  <strong>{rejectRecipe.title}</strong>
</p>

{rejectRecipe.status === 'APPROVED' && (
  <div className={styles.warningBox} style={{ marginTop: '12px', background: '#fee2e2' }}>
    <i className="fa-solid fa-triangle-exclamation" style={{ color: '#dc2626' }}></i>
    <div>
      <strong>Cảnh báo:</strong> Công thức này đã được duyệt và đang hiển thị công khai.
      Việc từ chối sẽ <strong>ẩn ngay lập tức</strong> công thức khỏi người dùng.
    </div>
  </div>
)}
            
            <textarea
              className={styles.rejectTextarea}
              placeholder="Vui lòng nhập lý do từ chối (bắt buộc)..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
            />
            
            <div className={styles.confirmActions}>
              <button
                type="button"
                onClick={() => setRejectRecipe(null)}
                className={`${styles.confirmBtn} ${styles.btnCancel}`}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleReject}
                className={`${styles.confirmBtn} ${styles.btnConfirm}`}
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}

{/* Delete Modal (Hard Delete) */}
{deleteRecipe && (
  <div className={`${styles.modal} ${styles.active}`} onClick={() => setDeleteRecipe(null)}>
    <div className={`${styles.modalContent} ${styles.deleteDialog}`} onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setDeleteRecipe(null)} className={styles.modalClose}>
        <i className="fa-solid fa-xmark"></i>
      </button>
      
      <div className={`${styles.confirmIcon} ${styles.deleteIcon}`}>
        <i className="fa-solid fa-triangle-exclamation"></i>
      </div>
      
      <h3 className={`${styles.confirmTitle} ${styles.deleteTitle}`}>
        ⚠️ Xóa vĩnh viễn công thức
      </h3>
      
      <p className={styles.confirmMessage}>
        Bạn đang thực hiện <strong style={{color: '#dc2626'}}>XÓA CỨNG</strong> công thức: 
        <br/>
        <strong>{deleteRecipe.title}</strong>
      </p>
      
      <div className={styles.warningBox}>
        <i className="fa-solid fa-circle-exclamation"></i>
        <div>
          <strong>Cảnh báo nghiêm trọng:</strong>
          <ul>
            <li>Công thức sẽ bị xóa <strong>VĨNH VIỄN</strong></li>
            <li>Tất cả dữ liệu liên quan (ảnh, video, bình luận, like) sẽ bị xóa</li>
            <li><strong>KHÔNG THỂ KHÔI PHỤC</strong> sau khi xóa</li>
          </ul>
        </div>
      </div>
      
      <div className={styles.confirmActions}>
        <button
          type="button"
          onClick={() => setDeleteRecipe(null)}
          className={`${styles.confirmBtn} ${styles.btnCancel}`}
        >
          <i className="fa-solid fa-arrow-left"></i> Hủy bỏ
        </button>
        <button
          type="button"
          onClick={handleHardDelete}
          className={`${styles.confirmBtn} ${styles.btnConfirmDelete}`}
        >
          <i className="fa-solid fa-trash-can"></i> Xác nhận xóa vĩnh viễn
        </button>
      </div>
    </div>
  </div>
)}


    </div>
  );
}

