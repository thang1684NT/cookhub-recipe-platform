// src/components/admin/sidebar/AdminSidebar.tsx
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import styles from '../../../styles/admin/AdminSidebar.module.scss';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}
// src/components/admin/sidebar/AdminSidebar.tsx

const menu = [
  {
    title: "QUẢN TRỊ",
    items: [
      { to: '/admin/dashboard', icon: 'fa-gauge-high', label: 'Dashboard' },
      { to: '/admin/users', icon: 'fa-users', label: 'Người dùng' },
    ]
  },
  {
    title: "QUẢN LÝ NỘI DUNG",
    items: [
      { to: '/admin/recipes', icon: 'fa-utensils', label: 'Công thức' },
      { to: '/admin/categories', icon: 'fa-list', label: 'Danh mục' },
      { to: '/admin/reports', icon: 'fa-flag', label: 'Báo cáo' },
    ]
  },
  {
    title: "HỆ THỐNG",
    items: [
      { to: '/admin/profile', icon: 'fa-user', label: 'Hồ sơ của tôi' },  
    ]
  }
];
export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" 
          onClick={onClose}
        />
      )}

      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
        {/* HEADER */}
       

        {/* NAV MENU */}
        <nav className={styles.navMenu}>
          {menu.map((section, idx) => (
            <div key={idx} className={styles.navSection}>
              <div className={styles.navSectionTitle}>{section.title}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => 
                    `${styles.navItem} ${isActive ? styles.active : ''}`
                  }
                  onClick={() => window.innerWidth < 1024 && onClose()}
                >
                  <i className={`fa-solid ${item.icon} ${styles.navIcon}`}></i>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* FOOTER - NÚT ĐĂNG XUẤT */}
        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
          >
            <i className="fa-solid fa-right-from-bracket"></i>
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}