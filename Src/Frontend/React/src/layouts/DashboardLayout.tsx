import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { SidebarProvider, useSidebar } from '../contexts/SidebarContext';
import styles from '../styles/Layout.module.scss';

const DashboardLayoutContent = () => {
    const { isCollapsed } = useSidebar();

    return (
        <div className={styles.dashboardLayout}>
            <Sidebar />
            <div className={`${styles.mainArea} ${isCollapsed ? styles.sidebarCollapsed : ''}`}>
                <Topbar />
                <main className={styles.content}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

const DashboardLayout = () => {
    return (
        <SidebarProvider>
            <DashboardLayoutContent />
        </SidebarProvider>
    );
};

export default DashboardLayout;
