import { useEffect } from 'react';
import { useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';
import AdminProfile from '../pages/admin/AdminProfile'; // ✅ THÊM DÒNG NÀY
import RecipeDetail from '../pages/RecipeDetail'; // ← ĐÚNG TÊN FILE
import Login from '../pages/Login';
import Register from '../pages/Register';
import ForgotPassword from '../pages/ForgotPassword';
import VerifyEmail from '../pages/VerifyEmail';
import LandingPage from '../pages/LandingPage';

import DashboardLayout from '../layouts/DashboardLayout';
import AdminLayout from '../layouts/AdminLayout';
import ModeratorLayout from '../layouts/ModeratorLayout';

import ModeratorDashboard from '../pages/moderator/ModeratorDashboard';
import ModeratorRecipes from '../pages/moderator/ModeratorRecipes';
import ModeratorNotificationsPage from '../pages/moderator/ModeratorNotificationsPage';
import Profile from '../pages/profile/Profile';
import PublicProfile from '../pages/Profile';

import ModeratorReports from '../pages/moderator/ModeratorReports';
import { dashboardRoutes, resolveDashboardPath } from './routes';

import AdminUsers from '../pages/admin/AdminUsers';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminCategories from '../pages/admin/AdminCategories';
import AdminRecipes from '../pages/admin/AdminRecipes';
import AdminReports from '../pages/admin/AdminReports';
import AdminSettings from '../pages/admin/AdminSettings';

const LoadingScreen = () => (
  <div className="flex items-center justify-center h-screen text-2xl">Đang tải...</div>
);

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const RoleProtectedRoute = ({
  children,
  allowedRoles
}: {
  children: React.ReactNode;
  allowedRoles: number[];
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!user || !allowedRoles.includes(user.roleId)) {
    return <Navigate to="/home" replace />;
  }
  return <>{children}</>;
};

export default function AppRouter() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const defaultRoute = user ? apiClient.getRouteByRole(user.roleId) : '/home';

  // Auto redirect khi user thay đổi
  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      const publicPaths = ['/login', '/register', '/forgot-password', '/verify-email'];
      if (!publicPaths.includes(window.location.pathname)) {
        navigate('/', { replace: true });
      }
    } else if (user) {
      // Chỉ redirect nếu đang ở trang public
      const publicPaths = ['/login', '/register', '/forgot-password', '/verify-email'];
      if (publicPaths.includes(window.location.pathname)) {
        navigate(defaultRoute, { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, user, navigate, defaultRoute]);

  if (isLoading) return <LoadingScreen />;

  return (
    <Routes>
      {/* INDEX ROUTE - TRƯỚC TIÊN */}
      <Route index element={<LandingPage />} />

      {/* PUBLIC ROUTES */}
      <Route
        path="/"
        element={!isAuthenticated ? <LandingPage /> : <Navigate to={defaultRoute} replace />}
      />
      <Route
        path="/login"
        element={!isAuthenticated ? <Login /> : <Navigate to={defaultRoute} replace />}
      />
      <Route
        path="/register"
        element={!isAuthenticated ? <Register /> : <Navigate to="/home" replace />}
      />
      <Route
        path="/forgot-password"
        element={!isAuthenticated ? <ForgotPassword /> : <Navigate to="/home" replace />}
      />
      <Route
        path="/verify-email"
        element={!isAuthenticated ? <VerifyEmail /> : <Navigate to="/home" replace />}
      />

      {/* USER DASHBOARD */}
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/home" replace />} />
        {dashboardRoutes.map(route => (
          <Route
            key={route.id}
            path={resolveDashboardPath(route.path)}
            element={<route.component />}
          />
        ))}
        <Route path="/profile" element={<PublicProfile />} />
      </Route>

      {/* MODERATOR PANEL - Role 2 */}
      <Route
        path="/moderator"
        element={
          <RoleProtectedRoute allowedRoles={[2]}>
            <ModeratorLayout />
          </RoleProtectedRoute>
        }
      >
        <Route index element={<ModeratorDashboard />} />
        <Route path="recipes" element={<ModeratorRecipes />} />
        <Route path="reports" element={<ModeratorReports />} />
        <Route path="notifications" element={<ModeratorNotificationsPage />} />
      </Route>

      {/* ADMIN PANEL - Role 3 – ĐÃ BỔ SUNG ĐỦ TẤT CẢ TRANG */}
      <Route
        path="/admin"
        element={
          <RoleProtectedRoute allowedRoles={[3]}>
            <AdminLayout />
          </RoleProtectedRoute>
        }
      >
        {/* Trang mặc định khi vào /admin */}
        <Route index element={<Navigate to="/admin/dashboard" replace />} />

        {/* Các trang Admin */}
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="recipes" element={<AdminRecipes />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="profile" element={<AdminProfile />} /> {/* ✅ THÊM DÒNG NÀY */}
        <Route path="recipes/:id" element={<RecipeDetail />} />

      </Route>
      {/* PROFILE */}
      <Route
        path="/my-profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* 404 FALLBACK */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? defaultRoute : '/'} replace />}
      />
    </Routes>
  );
}