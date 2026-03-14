// src/layouts/AdminLayout.tsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AdminSidebar from '../components/admin/sidebar/AdminSidebar';
import AdminTopbar from '../components/admin/topbar/AdminTopbar';
import { useState } from 'react';
import { AdminAlertProvider } from '../contexts/AdminAlertContextAdminAlertContext'; // ← ĐÚNG TÊN FILE

export default function AdminLayout() {
  const { user, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Đang tải...</div>;
  }

  if (!user || user.roleId !== 3) {
    return <Navigate to="/home" replace />;
  }

  return (
    <AdminAlertProvider>
      <div className="flex h-screen bg-gray-50 overflow-hidden">
        <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminTopbar toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
          <main className="flex-1 overflow-y-auto bg-gray-50 p-4 lg:p-8 admin-content">
  <Outlet />
</main>
        </div>
      </div>
    </AdminAlertProvider>
  );
}