import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import styles from '../styles/ModeratorLayout.module.scss';

const menuItems = [
    { key: 'dashboard', label: 'Thống kê', icon: 'fa-gauge', path: '/moderator' },
    { key: 'notifications', label: 'Thông báo', icon: 'fa-bell', path: '/moderator/notifications', disabled: false },
    
    { key: "recipes", label: "Bài viết", icon: "fa-list", path: "/moderator/recipes" },
    { key: "reports", label: "Báo cáo vi phạm", icon: "fa-flag", path: "/moderator/reports" },
    
];

const ModeratorLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const handleNavigate = (path: string, disabled?: boolean) => {
        if (disabled) return;
        navigate(path);
    };

    return (
        <div className={styles.layout}>
            <aside className={styles.sidebar}>
                <div className={styles.logo} onClick={() => navigate('/moderator')}>
                    <span>CookHub</span>
                    <small>Moderator</small>
                </div>
                <nav className={styles.menu}>
                    {menuItems.map(item => {
                        // Exact match for dashboard, startsWith for others
                        const isActive = item.path === '/moderator' 
                            ? location.pathname === '/moderator'
                            : location.pathname.startsWith(item.path) && location.pathname !== '/moderator';
                        
                        return (
                            <button
                                key={item.key}
                                className={`${styles.menuItem} ${isActive ? styles.active : ''} ${item.disabled ? styles.disabled : ''}`}
                                onClick={() => handleNavigate(item.path, item.disabled)}
                            >
                                <i className={`fa-solid ${item.icon}`} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>
                <div className={styles.bottomArea}>
                    <div className={styles.userInfo}>
                        <div className={styles.avatar}>{user?.fullName?.charAt(0).toUpperCase() || 'M'}</div>
                        <div>
                            <div className={styles.name}>{user?.fullName || user?.username}</div>
                            <div className={styles.role}>Moderator</div>
                        </div>
                    </div>
                    <button className={styles.logoutButton} onClick={logout}>
                        <i className="fa-solid fa-right-from-bracket" /> Đăng xuất
                    </button>
                </div>
            </aside>
            <main className={styles.content}>
                <Outlet />
            </main>
        </div>
    );
};

export default ModeratorLayout;
