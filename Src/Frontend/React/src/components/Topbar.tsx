// src/components/Topbar.tsx
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useSidebar } from '../contexts/SidebarContext';
import { profileService } from '../services/profile/ProfileService';
import { ChefHat, Plus } from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';
import styles from '../styles/Topbar.module.scss';

const Topbar = () => {
    const { user, logout } = useAuth();
    const { unreadCount } = useNotifications();
    const { toggleSidebar } = useSidebar();
    const navigate = useNavigate();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    const displayName = useMemo(() => {
        if (user?.fullName && user.fullName.trim().length > 0) return user.fullName;
        if (user?.username && user.username.trim().length > 0) return user.username;
        return 'Người dùng';
    }, [user]);

    const displayEmail = useMemo(() => {
        if (user?.email && user.email.trim().length > 0) return user.email;
        return 'user@example.com';
    }, [user]);

    const displayUsername = useMemo(() => {
        if (user?.username && user.username.trim().length > 0) return `@${user.username}`;
        return `@${displayEmail.split('@')[0]}`;
    }, [user, displayEmail]);

    const avatarUrl = useMemo(() => {
        if (user?.avatarUrl) {
            return profileService.buildAvatarUrl(user.avatarUrl);
        }
        return '';
    }, [user]);

    const initials = useMemo(() => profileService.getInitials(displayName), [displayName]);

    const roleBadge = useMemo(() => {
        const roleId = user?.roleId ?? 1;
        if (roleId === 3) {
            return { label: 'Admin', className: styles.badgeAdmin };
        }
        if (roleId === 2) {
            return { label: 'Premium', className: styles.badgePremium };
        }
        return { label: 'Basic', className: styles.badgeBasic };
    }, [user]);


    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    const handleGoHome = () => {
        navigate('/home');
    };

    const handleGoNotifications = () => {
        setShowNotifications(prev => !prev);
        setShowUserMenu(false);
    };


    return (
        <header className={styles.topbar}>
            <div className={styles.leftSection}>
                <button
                    type="button"
                    className={styles.menuButton}
                    onClick={toggleSidebar}
                    aria-label="Toggle Sidebar"
                >
                    <i className="fa-solid fa-bars"></i>
                </button>
                <button
                    type="button"
                    className={styles.logoWrapper}
                    onClick={handleGoHome}
                >
                    <ChefHat className={styles.logoIcon} size={24} />
                    <div className={styles.logoText}>CookHub</div>
                </button>
            </div>

            <div className={styles.rightSection}>

                <button
                    type="button"
                    className={styles.createButton}
                    onClick={() => navigate('/create')}
                    aria-label="Tạo công thức"
                >
                    <Plus size={18} />
                    <span>Tạo công thức</span>
                </button>

                <div className={styles.notificationWrapper}>
                    <button
                        type="button"
                        className={styles.notificationButton}
                        onClick={handleGoNotifications}
                        aria-label="Notifications"
                    >
                        <i className="fa-regular fa-bell"></i>
                        {unreadCount > 0 && (
                            <span className={`${styles.notificationBadge} ${styles.notificationBadgePulse}`}>
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>
                    <NotificationDropdown
                        isOpen={showNotifications}
                        onClose={() => setShowNotifications(false)}
                    />
                </div>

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
                                        navigate('/my-profile');
                                        setShowUserMenu(false);
                                    }}
                                >
                                    <i className="fa-solid fa-user"></i>
                                    <span>Hồ sơ của tôi</span>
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
                    )}
                </div>
            </div>
        </header>
    );
};

export default Topbar;
