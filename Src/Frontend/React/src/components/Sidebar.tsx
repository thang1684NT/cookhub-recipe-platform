import { useMemo } from 'react';

import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import styles from '../styles/Sidebar.module.scss';
import { dashboardRoutes, resolveDashboardPath } from '../router/routes';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';

export default function Sidebar() {
    const { isCollapsed } = useSidebar();
    const { logout } = useAuth();

    const location = useLocation();
    const navigate = useNavigate();

    const menuSections = useMemo(() => {
        const visibleRoutes = dashboardRoutes.filter(route => route.showInSidebar && route.sidebar);
        const sectionMap = new Map<string, typeof visibleRoutes>();

        visibleRoutes.forEach(route => {
            if (!route.sidebar) return;
            const section = route.sidebar.section;
            if (!sectionMap.has(section)) {
                sectionMap.set(section, []);
            }
            sectionMap.get(section)!.push(route);
        });

        return Array.from(sectionMap.entries()).map(([section, routes]) => ({ section, routes }));
    }, []);

    const isRouteActive = (routePath: string) => {
        const resolvedPath = resolveDashboardPath(routePath);
        return matchPath({ path: resolvedPath, end: true }, location.pathname) !== null;
    };

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    const handleNavItemClick = (path: string) => {
        navigate(resolveDashboardPath(path));
    };

    return (
        <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}>
            <nav className={styles.navMenu}>
                {menuSections.map(({ section, routes }) => (
                    <div key={section} className={styles.navSection}>
                        {!isCollapsed && <div className={styles.navSectionTitle}>{section}</div>}
                        {routes.map(route => (
                            <a
                                key={route.id}
                                href="#"
                                className={`${styles.navItem} ${isRouteActive(route.path) ? styles.active : ''}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleNavItemClick(route.path);
                                }}
                                title={isCollapsed ? route.sidebar?.label : undefined}
                            >
                                <i className={`${styles.navIcon} fa-solid ${route.sidebar?.icon}`}></i>
                                {!isCollapsed && <span>{route.sidebar?.label}</span>}
                            </a>
                        ))}
                    </div>
                ))}
            </nav>

            <div className={styles.sidebarFooter}>
                <div
                    className={`${styles.menuItem} ${styles.logoutItem}`}
                    onClick={handleLogout}
                    title={isCollapsed ? 'Đăng xuất' : undefined}
                >
                    <i className="fa-solid fa-sign-out-alt"></i>
                    {!isCollapsed && <span>Đăng xuất</span>}
                </div>
            </div>
        </aside>
    );
}