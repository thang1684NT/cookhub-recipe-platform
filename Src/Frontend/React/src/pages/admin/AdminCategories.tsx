// src/pages/admin/AdminCategories.tsx
import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';
import styles from '../../styles/admin/adminCategory.module.scss';

interface Category {
  id: number;
  name: string;
  description: string | null;
  recipesCount: number;
  createdAt: string;
}

export default function AdminCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const pageSize = 10;

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await apiClient.get('/api/categories');
      if (res.status === 200) {
        const data = res.data || [];
        setAllCategories(data);
        setCategories(data);
      }

    } catch (err: any) {
      toast.error('Lỗi tải danh mục');
    } finally {
      setLoading(false);
    }
  };

  const filtered = React.useMemo(() => {
    let filtered = allCategories;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
      );
    }
    return filtered;
  }, [allCategories, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const openCreate = () => {
    setEditingId(null);
    setFormData({ name: '', description: '' });
    setShowModal(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setFormData({ name: cat.name, description: cat.description || '' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Vui lòng nhập tên danh mục');
      return;
    }

    try {
      if (editingId) {
        await apiClient.put(`/api/categories/${editingId}`, {
          name: formData.name.trim(),
          description: formData.description.trim() || null,
        });
        toast.success('Cập nhật thành công!');
      } else {
        await apiClient.post('/api/categories', {
          name: formData.name.trim(),
          description: formData.description.trim() || null,
        });
        toast.success('Thêm danh mục thành công!');
      }
      closeModal();
      setPage(1);
      loadCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi server');
    }
  };

  const deleteCategory = async (id: number) => {
    if (!window.confirm('Xóa danh mục này? Các công thức liên quan có thể bị ảnh hưởng!')) return;

    setDeletingId(id);
    try {
      await apiClient.delete(`/api/categories/${id}`);
      toast.success('Xóa thành công!');
      setPage(1);
      loadCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa (có công thức đang dùng)');
    } finally {
      setDeletingId(null);
    }
  };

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
        {/* Page Title - GIỐNG ADMINRECIPES */}
        <h1 className={styles.pageTitle}>
          <i className="fa-solid fa-list"></i> Quản Lý Danh Mục
        </h1>
        <p className={styles.pageSubtitle}>Quản lý danh mục món ăn của bạn</p>

        {/* Stats Cards */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
              <i className="fa-solid fa-folder"></i>
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{allCategories.length}</div>
              <div className={styles.statLabel}>Tổng danh mục</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
              <i className="fa-solid fa-utensils"></i>
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>
                {allCategories.reduce((sum, cat) => sum + (cat.recipesCount || 0), 0)}
              </div>
              <div className={styles.statLabel}>Tổng công thức</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
              <i className="fa-solid fa-search"></i>
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{filtered.length}</div>
              <div className={styles.statLabel}>Kết quả tìm kiếm</div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className={styles.filterBar}>
          <div className={styles.searchWrapper}>
            <i className="fa-solid fa-search"></i>
            <input
              type="text"
              placeholder="Tìm kiếm theo tên hoặc mô tả..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button 
                className={styles.clearSearch} 
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                <i className="fa-solid fa-times"></i>
              </button>
            )}
          </div>

          <button onClick={openCreate} className={styles.btnAdd}>
            <i className="fa-solid fa-plus"></i>
            <span>Thêm danh mục</span>
          </button>
        </div>

        {/* Table */}
        {paginated.length === 0 ? (
          <div className={styles.noCategories}>
            <div className={styles.emptyIcon}>
              <i className="fa-solid fa-folder-open"></i>
            </div>
            <h3>Không tìm thấy danh mục</h3>
            <p>
              {search 
                ? `Không có kết quả nào cho "${search}"`
                : 'Bắt đầu bằng cách thêm danh mục đầu tiên'
              }
            </p>
            {!search && (
              <button onClick={openCreate} className={styles.btnAddEmpty}>
                <i className="fa-solid fa-plus"></i>
                Thêm danh mục đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}></th>
                  <th>Tên danh mục</th>
                  <th>Mô tả</th>
                  <th style={{ width: '120px', textAlign: 'center' }}>Công thức</th>
                  <th style={{ width: '120px', textAlign: 'center' }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((cat) => (
                  <tr key={cat.id} className={styles.tableRow}>
                    <td>
                      <div className={styles.categoryIcon}>
                        <i className="fa-solid fa-tag"></i>
                      </div>
                    </td>
                    <td>
                      <div className={styles.categoryName}>{cat.name}</div>
                    </td>
                    <td>
                      <div className={styles.categoryDesc}>
                        {cat.description || <span className={styles.noDesc}>Chưa có mô tả</span>}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={styles.badge}>{cat.recipesCount || 0}</span>
                    </td>
                    <td>
                      <div className={styles.categoryActions}>
                        <button 
                          onClick={() => openEdit(cat)} 
                          className={`${styles.btnAction} ${styles.btnEdit}`} 
                          title="Chỉnh sửa"
                        >
                          <i className="fa-solid fa-pen"></i>
                        </button>
                        <button 
                          onClick={() => deleteCategory(cat.id)} 
                          className={`${styles.btnAction} ${styles.btnDelete}`}
                          title="Xóa"
                          disabled={deletingId === cat.id}
                        >
                          {deletingId === cat.id ? (
                            <i className="fa-solid fa-spinner fa-spin"></i>
                          ) : (
                            <i className="fa-solid fa-trash"></i>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.pagination}>
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className={styles.pageBtn}
            >
              <i className="fa-solid fa-chevron-left"></i>
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`${styles.pageBtn} ${page === pageNum ? styles.active : ''}`}
                >
                  {pageNum}
                </button>
              );
            })}

            {totalPages > 5 && <span className={styles.pageDots}>...</span>}

            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className={styles.pageBtn}
            >
              <i className="fa-solid fa-chevron-right"></i>
            </button>

            <span className={styles.pageInfo}>
              Trang {page} / {totalPages} • {filtered.length} danh mục
            </span>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={closeModal}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button onClick={closeModal} className={styles.modalClose}>
              <i className="fa-solid fa-times"></i>
            </button>
            
            <div className={styles.modalHeader}>
              <div className={styles.modalIconWrapper}>
                <i className={`fa-solid ${editingId ? 'fa-pen' : 'fa-plus'}`}></i>
              </div>
              <h2 className={styles.modalTitle}>
                {editingId ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
              </h2>
              <p className={styles.modalSubtitle}>
                {editingId 
                  ? 'Cập nhật thông tin danh mục của bạn'
                  : 'Tạo danh mục mới cho các công thức nấu ăn'
                }
              </p>
            </div>

            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label>
                  <i className="fa-solid fa-tag"></i>
                  Tên danh mục <span className={styles.required}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ví dụ: Món Việt, Món Âu, Món Chay..."
                  autoFocus
                />
              </div>

              <div className={styles.formGroup}>
                <label>
                  <i className="fa-solid fa-align-left"></i>
                  Mô tả
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả ngắn gọn về danh mục này..."
                />
              </div>

              <div className={styles.modalActions}>
                <button type="button" onClick={closeModal} className={styles.btnCancel}>
                  <i className="fa-solid fa-times"></i>
                  Hủy bỏ
                </button>
                <button type="submit" className={styles.btnSave}>
                  <i className={`fa-solid ${editingId ? 'fa-check' : 'fa-plus'}`}></i>
                  {editingId ? 'Cập nhật' : 'Thêm mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}