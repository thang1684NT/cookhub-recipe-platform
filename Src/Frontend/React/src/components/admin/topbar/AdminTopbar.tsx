import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { profileService } from '../../../services/profile/ProfileService';
import { ChefHat, Bell, CheckCircle, Trash2, Loader2 } from 'lucide-react';
import { useAdminAlerts } from '../../../contexts/AdminAlertContextAdminAlertContext'; // ĐÚNG RỒI
import styles from '../../../styles/admin/AdminTopbar.module.scss';

interface AdminTopbarProps {
  toggleSidebar: () => void;
}

const AdminTopbar = ({ toggleSidebar }: AdminTopbarProps) => {


  const { totalCount, alerts, isLoading, markAsRead, clearAll } = useAdminAlerts();
  const [showDropdown, setShowDropdown] = useState(false);
  const { user, logout, refreshUser } = useAuth(); // THÊM refreshUser VÀO ĐÂY!
  const navigate = useNavigate();


  const [showAdminAlerts, setShowAdminAlerts] = useState(false);

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  const displayName = useMemo(() =>
    user?.fullName?.trim() || user?.username || 'Admin',
    [user]);

  const initials = useMemo(() =>
    profileService.getInitials(displayName),
    [displayName]);

  const avatarUrl = user?.avatarUrl
    ? profileService.buildAvatarUrl(user.avatarUrl)
    : '';



  // NGHE SỰ KIỆN KHI USER THAY ĐỔI (avatar, name, v.v.)
  useEffect(() => {
    const handleStorageChange = () => {
      // Force re-render khi localStorage thay đổi
      window.location.reload(); // Cách nhanh nhất
      // Hoặc nếu bạn dùng state từ context → gọi refreshUser()
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    const tod = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    setTimeOfDay(tod);

    const formatter = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    setCurrentDate(formatter.format(now));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  const displayEmail = useMemo(() =>
    user?.email?.trim() || 'admin@cookhub.com',
    [user]);

  const displayUsername = useMemo(() => {
    if (user?.username && user.username.trim().length > 0) return `@${user.username}`;
    return `@${displayEmail.split('@')[0]}`;
  }, [user, displayEmail]);

  const roleBadge = useMemo(() => {
    const roleId = user?.roleId ?? 1;
    if (roleId === 3) return { label: 'Admin', className: styles.badgeAdmin };
    if (roleId === 2) return { label: 'Moderator', className: styles.badgeMod };
    return { label: 'User', className: styles.badgeUser };
  }, [user]);


  return (
    <header className={styles.topbar}>

      <div className={styles.leftSection}>
        <button className={styles.logoWrapper} onClick={() => navigate('/admin/dashboard')}>
          <ChefHat className={styles.logoIcon} size={24} />
          <div className={styles.logoText}>CookHub</div>
        </button>
      </div>

      <div className={styles.centerSpacer} />

      <div className={styles.rightSection}>


        <div className={styles.greetingDesktop}>
          <div className={styles.greetingLine}>
            <span>Good {timeOfDay}, </span>
            <span className={styles.greetingName}>{displayName}</span>!
          </div>
          <div className={styles.greetingDate}>{currentDate}</div>
        </div>

        {/* CHUÔNG ADMIN ALERT – ĐẸP NHƯ FILAMENT */}
        {/* CHUÔNG ADMIN ALERT – ĐẸP NHƯ DASHBOARD, TỰ ĐÁNH DẤU ĐÃ ĐỌC */}
        {/* CHUÔNG SIÊU ĐẸP – ĐÃ HOÀN HẢO 1000% */}
        <div className={styles.notificationWrapper}>
          <button
            type="button"
            onClick={() => setShowDropdown(prev => !prev)}
            className={`${styles.notificationButton} ${totalCount > 0 ? styles.hasAlerts : styles.read}`}
          >
            {isLoading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Bell size={20} />
            )}
            {totalCount > 0 && (
              <span className={styles.alertBadge}>
                {totalCount > 99 ? '99+' : totalCount}
              </span>
            )}
          </button>

          {/* DROPDOWN SIÊU ĐẸP – CÓ ĐÁNH DẤU + XÓA SẠCH */}
          {showDropdown && (
            <div className={styles.adminAlertDropdown} onClick={(e) => e.stopPropagation()}>
              {/* HEADER */}
              <div className={styles.dropdownHeader}>
                <div>
                  <strong>Thông báo</strong>
                  <span className={styles.count}>
                    {totalCount > 0 ? ` (${totalCount} mới)` : ''}
                  </span>
                </div>

                {/* 2 NÚT HÀNH ĐỘNG */}
                {/* 2 NÚT HÀNH ĐỘNG – HIỆN NÚT XÓA DÙ ĐÃ ĐỌC HẾT */}
                {(totalCount > 0 || alerts.length > 0) && (
                  <div className={styles.headerActions}>
                    {/* Chỉ hiện nút "Đánh dấu đã đọc" khi còn chưa đọc */}
                    {totalCount > 0 && (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await markAsRead();
                          setShowDropdown(false); // optional: đóng dropdown sau khi đọc
                        }}
                        className={styles.actionBtn}
                        title="Đánh dấu đã đọc"
                      >
                        <CheckCircle size={16} />
                      </button>
                    )}

                    {/* Luôn hiện nút Xóa nếu còn cảnh báo (dù đã đọc) */}
                    {alerts.length > 0 && (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (confirm('Xóa sạch tất cả cảnh báo hệ thống? Không thể khôi phục!')) {
                            await clearAll();
                            setShowDropdown(false);
                          }
                        }}
                        className={`${styles.actionBtn} ${styles.danger}`}
                        title="Xóa tất cả"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* BODY */}
              <div className={styles.dropdownBody}>
                {alerts.length === 0 ? (
                  <div className={styles.emptyState}>
                    <i className="fa-solid fa-bell-slash text-gray-300 mb-3" style={{ fontSize: '40px' }}></i>
                    <p className="text-gray-500">Bạn chưa có thông báo nào</p>
                  </div>
                ) : (
                  alerts.map((a, i) => (
                    <div
                      key={a.title + a.count}
                      className={`${styles.alertItem} ${a.type === 'danger' ? styles.danger : styles.warning}`}
                    >
                      <div className={styles.alertTitle}>{a.title}</div>
                      <div className={styles.alertMessage}>
                        {a.message} <strong>({a.count})</strong>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* FOOTER – NÚT ĐÁNH DẤU LỚN */}
              {totalCount > 0 && (
                <div className={styles.dropdownFooter}>
                  <button
                    onClick={async () => {
                      await markAsRead();
                      setShowDropdown(false);
                    }}
                    className={styles.footerBtn}
                  >
                    Đánh dấu tất cả đã đọc
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        {/* User Menu */}
        <div className={styles.userMenuWrapper}>
          <button
            type="button"
            className={styles.userButton}
            onClick={() => setShowUserMenu(prev => !prev)}
          >
            <div className={styles.userAvatar}>
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  onError={(e) => {
                    const img = e.currentTarget;
                    img.style.display = 'none';
                  }}
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
          </button>

          {showUserMenu && (
            <>
              <div className={styles.userDropdown}>
                <div className={styles.userDropdownHeader}>
                  <div className={styles.userDropdownAvatar}>
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>
                  <div className={styles.userDropdownInfo}>
                    <div className={styles.userDropdownName}>{displayName}</div>
                    <div className={styles.userDropdownEmail}>{displayEmail}</div>
                    <div className={styles.userDropdownUsername}>{displayUsername}</div>
                    <span className={`${styles.roleBadge} ${roleBadge.className}`}>
                      {roleBadge.label}
                    </span>
                  </div>
                </div>

                <div className={styles.userDropdownBody}>
                  <button
                    type="button"
                    className={styles.userDropdownItem}
                    onClick={() => {
                      navigate('/admin/profile');
                      setShowUserMenu(false);
                    }}
                  >
                    <i className="fa-solid fa-user"></i>
                    <span>Hồ sơ của tôi</span>
                  </button>

                  <button
                    type="button"
                    className={styles.userDropdownItem}
                    onClick={() => {
                      navigate('/admin/profile');  // ĐÃ SỬA: CHUYỂN HƯỚNG VÀO HỒ SƠ
                      setShowUserMenu(false);
                    }}
                  >
                    <i className="fa-solid fa-gear"></i>
                    <span>Hồ sơ & Cài đặt</span>  {/* Đổi tên cho rõ nghĩa luôn! */}
                  </button>

                  <button
                    type="button"
                    className={`${styles.userDropdownItem} ${styles.logoutItem}`}
                    onClick={handleLogout}
                  >
                    <i className="fa-solid fa-right-from-bracket"></i>
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
              <div className={styles.userDropdownOverlay} onClick={() => setShowUserMenu(false)} />
            </>
          )}
        </div>


      </div>
    </header>
  );
};

export default AdminTopbar;