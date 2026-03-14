// src/pages/admin/AdminUsers.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';
import styles from '../../styles/admin/AdminUsers.module.scss';
import { useLocation, useNavigate } from 'react-router-dom';
interface User {
  id: number;
  fullName: string;
  username: string;
  email: string;
  createdAt: string;
  roleId: number;
  roleName: string;
  status: string;
  avatarUrl?: string | null;   // ← THÊM DÒNG NÀY
}


interface DetailedUser {
  id: number;
  username: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  bio: string | null;
  level: string;
  trustScore: number;
  status: string;
  createdAt: string;
  roleName: string;
  recipesCount: number;
  followersCount: number;
  followingCount: number;
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'moderator' | 'banned'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [activeQuickDate, setActiveQuickDate] = useState<string>('');
  const pageSize = 10;

// Thêm vào phần useState (gần đầu file)
const [showCreateModal, setShowCreateModal] = useState(false);
const [creating, setCreating] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  // Modal & Confirmation
  const [selectedUser, setSelectedUser] = useState<DetailedUser | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    show: false,
    message: '',
    onConfirm: () => {},
  });
const [createForm, setCreateForm] = useState({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  fullName: '',
  gender: 'MALE' as const,
  dateOfBirth: null as string | null, // ← SIÊU NGẮN, SIÊU ĐẸP!
  bio: '',
  roleId: 1,
  level: 'NEW' as const,
  trustScore: 0,
  status: 'ACTIVE' as const
});
  // ✅ FIX 1: Dùng useCallback để tránh tạo function mới mỗi lần render
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/users?page=1&pageSize=1000');

      if (res.status === 200) {
        setUsers(res.data.data || []);
      }
    } catch (err) {
      toast.error('Lỗi tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, []); // Không có dependencies nên chỉ tạo 1 lần

  // ✅ FIX 2: Load users CHỈ 1 lần khi component mount
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // AUTO OPEN USER DETAIL KHI CÓ ?user=ID TRONG URL (từ Dashboard chuyển qua)
  // AUTO OPEN USER DETAIL KHI CÓ ?user=ID TRONG URL – FIX CHẮN 100%
  // AUTO OPEN USER TỪ DASHBOARD – SIÊU NGẮN, SIÊU CHUẨN, KHÔNG LỖI TYPE
useEffect(() => {
  const params = new URLSearchParams(location.search);
  const userIdParam = params.get('user');
  if (!userIdParam || selectedUser) return;

  const id = parseInt(userIdParam, 10);
  if (isNaN(id)) return;

  const fetchAndOpen = async () => {
    try {
      const res = await apiClient.get(`/api/users/${id}`);
      const userData = res.data; // ← ĐÚNG RỒI!

      if (userData) {
        setSelectedUser(userData);
        toast.success(`Đã mở hồ sơ: ${userData.fullName || userData.username}`);
      }
    } catch (err: any) {
      toast.error('Không tìm thấy người dùng');
    } finally {
      // Xóa query để URL sạch
      navigate('/admin/users', { replace: true });
    }
  };

  fetchAndOpen();
}, [location.search, navigate, selectedUser]);
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300); // Đợi 300ms sau khi user ngừng gõ

    return () => clearTimeout(timer);
  }, [search]);

  // Filter logic - dùng debouncedSearch thay vì search trực tiếp
  const filteredUsers = useMemo(() => {
    let filtered = users;

    // Search
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      filtered = filtered.filter(u =>
        (u.fullName || '').toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    }

    // Role filter
    if (roleFilter === 'user') filtered = filtered.filter(u => u.roleName === 'USER' && u.status !== 'BANNED');
    if (roleFilter === 'moderator') filtered = filtered.filter(u => u.roleName === 'MODERATOR');
    if (roleFilter === 'banned') filtered = filtered.filter(u => u.status === 'BANNED');

    // Date filter
    if (startDate || endDate) {
      filtered = filtered.filter(u => {
        const userDate = new Date(u.createdAt);
        userDate.setHours(0, 0, 0, 0);

        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (userDate < start) return false;
        }

        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (userDate > end) return false;
        }

        return true;
      });
    }

    return filtered;
  }, [users, debouncedSearch, roleFilter, startDate, endDate]);


  const formatDateString = useCallback((d: Date): string => {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }, []);

const getImageUrl = (path?: string | null): string => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `https://localhost:7060${path.startsWith('/') ? '' : '/'}${path}`;
};
  // ✅ FIX 4: Dùng useCallback cho các handler
  const setQuickDate = useCallback((type: string) => {
    setActiveQuickDate(type);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = now.getDate();
    const dayOfWeek = now.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7

    // Tính offset để Thứ Hai là đầu tuần (theo chuẩn Việt Nam)
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Nếu hôm nay CN → lùi 6 ngày để ra T2 tuần trước

    let start = '';
    let end = '';

    switch (type) {
      case 'Hôm nay': {
        start = end = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
        break;
      }
      case 'Hôm qua': {
        const yesterday = new Date(year, month, date - 1);
        start = end = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        break;
      }
      case 'Tuần này': {
        const weekStart = new Date(year, month, date + mondayOffset);
        const weekEnd = new Date(year, month, date + mondayOffset + 6);
        start = formatDateString(weekStart);
        end = formatDateString(weekEnd);
        break;
      }
      case 'Tuần trước': {
        const lastWeekStart = new Date(year, month, date + mondayOffset - 7);
        const lastWeekEnd = new Date(year, month, date + mondayOffset - 1);
        start = formatDateString(lastWeekStart);
        end = formatDateString(lastWeekEnd);
        break;
      }
      case 'Tháng này': {
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        start = formatDateString(monthStart);
        end = formatDateString(monthEnd);
        break;
      }
      case 'Tháng trước': {
        const lastMonthStart = new Date(year, month - 1, 1);
        const lastMonthEnd = new Date(year, month, 0);
        start = formatDateString(lastMonthStart);
        end = formatDateString(lastMonthEnd);
        break;
      }
      case 'Năm nay': {
        start = `${year}-01-01`;
        end = `${year}-12-31`;
        break;
      }
      case 'Năm trước': {
        const lastYear = year - 1;
        start = `${lastYear}-01-01`;
        end = `${lastYear}-12-31`;
        break;
      }
    }

    setStartDate(start);
    setEndDate(end);
  }, [formatDateString]);
  const clearDateFilter = useCallback(() => {
    setStartDate('');
    setEndDate('');
    setActiveQuickDate('');
    setPage(1);
  }, []);

  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, page]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize);

  // Confirmation dialog helper
  const showConfirm = useCallback((message: string, onConfirm: () => void) => {
    setConfirmDialog({ show: true, message, onConfirm });
  }, []);

  const handleConfirm = useCallback(() => {
    confirmDialog.onConfirm();
    setConfirmDialog({ show: false, message: '', onConfirm: () => {} });
  }, [confirmDialog]);

  // Actions
  const banUser = useCallback(async (id: number) => {
    showConfirm('Bạn có chắc chắn muốn cấm người dùng này?', async () => {
      try {
        await apiClient.delete(`/api/users/${id}`);
        toast.success('Đã cấm người dùng thành công!');
        fetchUsers();
      } catch {
        toast.error('Có lỗi xảy ra khi cấm người dùng');
      }
    });
  }, [showConfirm, fetchUsers]);

  const unbanUser = useCallback(async (id: number) => {
    showConfirm('Bạn có muốn gỡ cấm người dùng này?', async () => {
      try {
        await apiClient.patch(`/api/users/${id}/unban`);
        toast.success('Đã gỡ cấm thành công!');
        fetchUsers();
      } catch {
        toast.error('Có lỗi xảy ra khi gỡ cấm');
      }
    });
  }, [showConfirm, fetchUsers]);

  const promoteUser = useCallback(async (id: number) => {
    showConfirm('Thăng cấp người dùng này thành Moderator?', async () => {
      try {
        await apiClient.put(`/api/users/${id}`, { roleName: 'MODERATOR' });
        toast.success('Đã thăng cấp thành công!');
        fetchUsers();
      } catch {
        toast.error('Có lỗi xảy ra khi thăng cấp');
      }
    });
  }, [showConfirm, fetchUsers]);

  const demoteUser = useCallback(async (id: number) => {
    showConfirm('Hạ cấp người dùng này về User?', async () => {
      try {
        await apiClient.put(`/api/users/${id}`, { roleName: 'USER' });
        toast.success('Đã hạ cấp thành công!');
        fetchUsers();
      } catch {
        toast.error('Có lỗi xảy ra khi hạ cấp');
      }
    });
  }, [showConfirm, fetchUsers]);

  const deleteUser = useCallback(async (id: number) => {
    showConfirm('⚠️ XÓA VĨNH VIỄN người dùng này? Hành động không thể hoàn tác!', async () => {
      try {
        await apiClient.delete(`/api/users/${id}/hard`);
        toast.success('Đã xóa vĩnh viễn!');
        fetchUsers();
      } catch {
        toast.error('Có lỗi xảy ra khi xóa');
      }
    });
  }, [showConfirm, fetchUsers]);

  const getInitials = useCallback((name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  }, []);

  // ✅ FIX 5: Handlers cho input để tránh re-create function
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  }, []);

  const handleRoleFilterChange = useCallback((role: 'all' | 'user' | 'moderator' | 'banned') => {
    setRoleFilter(role);
    setPage(1);
  }, []);

  const handleStartDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setStartDate(e.target.value);
    setActiveQuickDate('');
    setPage(1);
  }, []);

  const handleEndDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEndDate(e.target.value);
    setActiveQuickDate('');
    setPage(1);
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
        <h1 className={styles.pageTitle}>
          <i className="fa-solid fa-users"></i> Quản Lý Người Dùng
        </h1>
        <p className={styles.pageSubtitle}>Xem và quản lý tất cả tài khoản trên hệ thống</p>


{/* NÚT TẠO USER MỚI – ĐẶT SAU <p className={styles.pageSubtitle}> */}
<div className={styles.headerActions}>
  <button
    onClick={() => setShowCreateModal(true)}
    className={styles.btnCreateUser}
  >
    <i className="fa-solid fa-user-plus"></i>
    Tạo người dùng mới
  </button>
</div>


        {/* Filter Bar */}
        <div className={styles.filterBar}>
          <div className={styles.filterRow}>
            <div className={styles.searchInput}>
              <i className="fa-solid fa-search"></i>
              <input
                type="text"
                placeholder="Tìm kiếm theo tên, email, username..."
                value={search}
                onChange={handleSearchChange}
              />
            </div>

            <div className={styles.roleTabs}>
              {(['all', 'user', 'moderator', 'banned'] as const).map((role) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => handleRoleFilterChange(role)}
                  className={`${styles.roleTab} ${roleFilter === role ? styles.active : ''}`}
                >
                  {role === 'all' && <><i className="fa-solid fa-users"></i> Tất cả</>}
                  {role === 'user' && <><i className="fa-solid fa-user"></i> User</>}
                  {role === 'moderator' && <><i className="fa-solid fa-shield-halved"></i> Moderator</>}
                  {role === 'banned' && <><i className="fa-solid fa-ban"></i> Bị cấm</>}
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
              {['Hôm nay', 'Hôm qua', 'Tuần này', 'Tuần trước', 'Tháng này', 'Tháng trước', 'Năm nay', 'Năm trước'].map((label) => (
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

        {/* Users Table */}
        <div className={styles.tableContainer}>
          <div className={styles.tableHeader}>
            <div></div>
            <div>Tên</div>
            <div>Email</div>
            <div>Tham gia</div>
            <div>Vai trò</div>
            <div>Hành động</div>
          </div>

          <div className={styles.tableBody}>
            {paginatedUsers.length === 0 ? (
              <div className={styles.noUsers}>
                <i className="fa-solid fa-users-slash"></i>
                <p>Không tìm thấy người dùng nào.</p>
              </div>
            ) : (
              paginatedUsers.map((user) => {
                const isBanned = user.status === 'BANNED';
                const isMod = user.roleName === 'MODERATOR';
                const isAdmin = user.roleName === 'ADMIN';
                const isCurrentUser = currentUser?.id != null && user.id === Number(currentUser.id);

                return (
                  <div key={user.id} className={styles.tableRow}>
                    <div className={styles.userAvatar}>
  {user.avatarUrl ? (
    <img 
      src={getImageUrl(user.avatarUrl)}
      alt={user.username}
      className={styles.userAvatarImg}
      onError={(e) => {
        e.currentTarget.style.display = 'none';
        e.currentTarget.nextElementSibling?.classList.remove('hidden');
      }}
    />
  ) : null}
  <div className={`${user.avatarUrl ? 'hidden' : ''}`}>
    {getInitials(user.fullName || user.username)}
  </div>
</div>
                    <div className={styles.userInfo}>
                      <div className={styles.userName}>{user.fullName || user.username}</div>
                      <div className={styles.userUsername}>@{user.username}</div>
                    </div>
                    <div className={styles.userEmail}>{user.email}</div>
                    <div className={styles.userJoined}>{format(new Date(user.createdAt), 'dd/MM/yyyy')}</div>
                    <div>
                      <span className={`${styles.userRole} ${styles[`role${user.roleName}`]}`}>
                        {user.roleName}
                      </span>
                    </div>
                    <div className={styles.userActions}>
       <button
  type="button"
  onClick={async () => {
    try {
      const res = await apiClient.get(`/api/users/${user.id}`);
      const userData = res.data; // ← Backend trả thẳng object, không có .data.data

      if (userData) {
        setSelectedUser(userData);
      }
    } catch (err: any) {
      toast.error('Không tải được thông tin');
    }
  }}
  className={`${styles.btnAction} ${styles.btnView}`}
  title="Xem chi tiết"
>
  <i className="fa-solid fa-eye"></i>
</button>

<button
  type="button"
  onClick={async () => {
    try {
      const res = await apiClient.get(`/api/users/${user.id}`);
      const userData = res.data;

      setCreateForm({
        username: userData.username,
        email: userData.email,
        password: '',
        confirmPassword: '',
        fullName: userData.fullName || '',
        gender: userData.gender || 'MALE',
        dateOfBirth: userData.dateOfBirth || null,
        bio: userData.bio || '',
        roleId: userData.roleName === 'MODERATOR' ? 2 : 1, // ĐÃ SỬA CHỖ NÀY!
        level: userData.level || 'NEW',
        trustScore: userData.trustScore || 0,
        status: userData.status || 'ACTIVE'
      });

      setSelectedUser(userData);
      setShowCreateModal(true);
    } catch (err: any) {
      toast.error('Không tải được thông tin người dùng');
    }
  }}
  className={`${styles.btnAction} ${styles.btnEdit}`}
  title="Sửa người dùng"
>
  <i className="fa-solid fa-pen-to-square"></i>
</button>

                      {!isAdmin && !isCurrentUser && (
                        <>
                          {isBanned ? (
                            <button
                              type="button"
                              onClick={() => unbanUser(user.id)}
                              className={`${styles.btnAction} ${styles.btnUnban}`}
                              title="Gỡ cấm"
                            >
                              <i className="fa-solid fa-check"></i>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => banUser(user.id)}
                              className={`${styles.btnAction} ${styles.btnBan}`}
                              title="Cấm người dùng"
                            >
                              <i className="fa-solid fa-ban"></i>
                            </button>
                          )}
                          {!isMod && (
                            <button
                              type="button"
                              onClick={() => promoteUser(user.id)}
                              className={`${styles.btnAction} ${styles.btnPromote}`}
                              title="Thăng cấp"
                            >
                              <i className="fa-solid fa-arrow-up"></i>
                            </button>
                          )}
                          {isMod && (
                            <button
                              type="button"
                              onClick={() => demoteUser(user.id)}
                              className={`${styles.btnAction} ${styles.btnDemote}`}
                              title="Hạ cấp"
                            >
                              <i className="fa-solid fa-arrow-down"></i>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteUser(user.id)}
                            className={`${styles.btnAction} ${styles.btnDelete}`}
                            title="Xóa vĩnh viễn"
                          >
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </>
                      )}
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
                  <button type="button" key={1} onClick={() => setPage(1)} className={styles.pageBtn}>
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
                  <button type="button" key={totalPages} onClick={() => setPage(totalPages)} className={styles.pageBtn}>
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
              Trang {page} / {totalPages} ({filteredUsers.length} người dùng)
            </span>
          </div>
        )}
      </div>

      {/* User Detail Modal */}
           {/* User Detail Modal - ĐẸP NHƯ TRONG DASHBOARD */}
      {selectedUser && (
        <div className={`${styles.modal} ${styles.active}`} onClick={() => setSelectedUser(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setSelectedUser(null)} className={styles.modalClose}>
              ×
            </button>

            <div className="text-center mb-8">
      {/* TRONG MODAL CHI TIẾT */}
<div className={styles.modalBigAvatar}>
  {selectedUser.avatarUrl && (
    <img 
      src={getImageUrl(selectedUser.avatarUrl)} 
      alt={selectedUser.fullName || selectedUser.username}
      onError={(e) => e.currentTarget.style.display = 'none'}
    />
  )}
  <div className={selectedUser.avatarUrl ? styles.hidden : ''}>
    {getInitials(selectedUser.fullName || selectedUser.username)}
  </div>
</div>
              <h3 className="text-2xl font-bold mt-4">
                {selectedUser.fullName || selectedUser.username}
              </h3>
              <p className="text-xl text-gray-600">@{selectedUser.username}</p>
              <p className="text-sm text-gray-500 mt-2">{selectedUser.email}</p>
            </div>

            <div className={styles.modalInfoGrid}>
              <div><strong>Level:</strong> <span className={styles.levelBadge}>{selectedUser.level}</span></div>
              <div><strong>Trust Score:</strong> <span className={styles.trustScore}>{selectedUser.trustScore}</span></div>
              <div><strong>Số công thức:</strong> {selectedUser.recipesCount}</div>
              <div><strong>Người theo dõi:</strong> {selectedUser.followersCount}</div>
              <div><strong>Đang theo dõi:</strong> {selectedUser.followingCount}</div>
              <div><strong>Trạng thái:</strong> 
                <span className={`${styles.statusBadge} ${selectedUser.status === 'BANNED' ? styles.statusBanned : ''}`}>
                  {selectedUser.status === 'BANNED' ? 'Bị cấm' : 'Hoạt động'}
                </span>
              </div>
              <div><strong>Tham gia:</strong> {format(new Date(selectedUser.createdAt), 'dd/MM/yyyy')}</div>
              <div><strong>Vai trò:</strong> 
                <span className={`${styles.userRole} ${styles[`role${selectedUser.roleName}`]}`}>
                  {selectedUser.roleName}
                </span>
              </div>
            </div>

            {selectedUser.bio && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <strong>Giới thiệu:</strong>
                <p className="mt-2 text-gray-700">{selectedUser.bio}</p>
              </div>
            )}

            <div className="mt-8 text-center space-x-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedUser.id.toString());
                  toast.success('Đã copy ID user');
                }}
                className={styles.btnSecondary}
              >
                Copy ID: {selectedUser.id}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Dialog */}
      {confirmDialog.show && (
        <div className={`${styles.modal} ${styles.active}`} onClick={() => setConfirmDialog({ ...confirmDialog, show: false })}>
          <div className={`${styles.modalContent} ${styles.confirmDialog}`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.confirmIcon}>
              <i className="fa-solid fa-circle-question"></i>
            </div>
            <h3 className={styles.confirmTitle}>Xác nhận</h3>
            <p className={styles.confirmMessage}>{confirmDialog.message}</p>
            <div className={styles.confirmActions}>
              <button
                type="button"
                onClick={() => setConfirmDialog({ ...confirmDialog, show: false })}
                className={`${styles.confirmBtn} ${styles.btnCancel}`}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`${styles.confirmBtn} ${styles.btnConfirm}`}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}


      {/* MODAL TẠO USER MỚI – SIÊU ĐẸP */}
{/* MODAL TẠO HOẶC SỬA USER – SIÊU ĐẸP, SIÊU ĐỈNH! */}
{/* MODAL TẠO HOẶC SỬA USER – ĐẸP NHƯỢT NHƯ FILAMENT, SIÊU ĐẦY ĐỦ! */}
{showCreateModal && (
  <div className={`${styles.modal} ${styles.active}`} onClick={() => setShowCreateModal(false)}>
    <div className={`${styles.modalContent} ${styles.createUserModal}`} onClick={e => e.stopPropagation()}>
      <button type="button" onClick={() => setShowCreateModal(false)} className={styles.modalClose}>
        ×
      </button>

      <h2 className={styles.modalTitle}>
        <i className="fa-solid fa-user-pen"></i>
        {selectedUser ? 'Sửa người dùng' : 'Tạo người dùng mới'}
      </h2>

      <form
      
    onSubmit={async (e) => {
  e.preventDefault();
  if (!selectedUser && createForm.password !== createForm.confirmPassword) {
    toast.error('Mật khẩu xác nhận không khớp!');
    return;
  }

  setCreating(true);
  try {
    if (selectedUser) {
      // === SỬA USER ===
      const payload = {
        fullName: createForm.fullName || null,
        gender: createForm.gender,
        dateOfBirth: createForm.dateOfBirth || null,
        bio: createForm.bio || null,
        roleId: createForm.roleId,
        level: createForm.level,
        trustScore: createForm.trustScore,
        status: createForm.status
      };

      await apiClient.put(`/api/users/${selectedUser.id}`, payload);
      toast.success('Cập nhật thành công!');

      
setSelectedUser({
  ...selectedUser,
  fullName: payload.fullName ?? selectedUser.fullName,
  gender: payload.gender ?? selectedUser.gender,
  dateOfBirth: payload.dateOfBirth ?? selectedUser.dateOfBirth,
  bio: payload.bio ?? selectedUser.bio,
  level: payload.level ?? selectedUser.level,
  trustScore: payload.trustScore ?? selectedUser.trustScore,
  status: payload.status ?? selectedUser.status,
  // roleName: payload.roleId === 2 ? 'MODERATOR' : 'USER'  // ← Nếu muốn cập nhật roleName  tao ở đây
});
    } else {
      // === TẠO USER MỚI ===
      await apiClient.post('/api/users/admin/create', createForm);
      toast.success('Tạo người dùng thành công!');
    }

    setShowCreateModal(false);
    fetchUsers();
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'Thao tác thất bại!');
  } finally {
    setCreating(false);
  }
}}>

        <div className={styles.formGrid}>
          {/* CHỈ HIỆN USERNAME + EMAIL + MẬT KHẨU KHI TẠO MỚI */}
          {!selectedUser && (
            <>
              <div>
                <label>Username *</label>
                <input
                  required
                  value={createForm.username}
                  onChange={e => setCreateForm({...createForm, username: e.target.value})}
                  placeholder="Nhập username"
                />
              </div>

              <div>
                <label>Email *</label>
                <input
                  required
                  type="email"
                  value={createForm.email}
                  onChange={e => setCreateForm({...createForm, email: e.target.value})}
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label>Mật khẩu *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={createForm.password}
                  onChange={e => setCreateForm({...createForm, password: e.target.value})}
                  placeholder="Ít nhất 6 ký tự"
                />
              </div>

              <div>
                <label>Xác nhận mật khẩu *</label>
                <input
                  required
                  type="password"
                  value={createForm.confirmPassword}
                  onChange={e => setCreateForm({...createForm, confirmPassword: e.target.value})}
                  placeholder="Nhập lại mật khẩu"
                />
              </div>
            </>
          )}

          {/* CÁC FIELD CHUNG CHO CẢ TẠO VÀ SỬA */}
          <div>
            <label>Họ tên</label>
            <input
              value={createForm.fullName}
              onChange={e => setCreateForm({...createForm, fullName: e.target.value})}
              placeholder="Nguyễn Văn A"
            />
          </div>

          <div>
            <label>Giới tính</label>
            <select value={createForm.gender} onChange={e => setCreateForm({...createForm, gender: e.target.value as any})}>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>

          <div>
            <label>Ngày sinh</label>
            <input
              type="date"
              value={createForm.dateOfBirth || ''}
              onChange={e => setCreateForm({
                ...createForm,
                dateOfBirth: e.target.value || null
              })}
            />
          </div>

          <div>
            <label>Vai trò</label>
            <select value={createForm.roleId} onChange={e => setCreateForm({...createForm, roleId: Number(e.target.value)})}>
              <option value={1}>USER</option>
              <option value={2}>MODERATOR</option>
            </select>
          </div>

          <div>
            <label>Level</label>
            <select value={createForm.level} onChange={e => setCreateForm({...createForm, level: e.target.value as any})}>
              <option value="NEW">NEW</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="TRUSTED">TRUSTED</option>
            </select>
          </div>

          <div>
            <label>Trust Score</label>
            <input
              type="number"
              value={createForm.trustScore}
              onChange={e => setCreateForm({...createForm, trustScore: Number(e.target.value)})}
              min="-100"
              max="1000"
            />
          </div>

          <div>
            <label>Trạng thái</label>
            <select value={createForm.status} onChange={e => setCreateForm({...createForm, status: e.target.value as any})}>
              <option value="ACTIVE">Hoạt động</option>
              <option value="INACTIVE">Chưa kích hoạt</option>
              <option value="BANNED">Bị cấm</option>
            </select>
          </div>

          <div className={styles.fullWidth}>
            <label>Giới thiệu (Bio)</label>
            <textarea
              rows={3}
              value={createForm.bio}
              onChange={e => setCreateForm({...createForm, bio: e.target.value})}
              placeholder="Giới thiệu ngắn về người dùng..."
            />
          </div>
        </div>

        <div className={styles.modalActions}>
          <button type="button" onClick={() => setShowCreateModal(false)} className={styles.btnCancel} disabled={creating}>
            Hủy
          </button>
          <button type="submit" disabled={creating} className={styles.btnCreate}>
            {creating ? 'Đang xử lý...' : selectedUser ? 'Cập nhật' : 'Tạo người dùng'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
    </div>
  );
}