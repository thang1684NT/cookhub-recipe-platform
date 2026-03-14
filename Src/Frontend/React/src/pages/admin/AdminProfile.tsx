// src/pages/admin/AdminProfile.tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../services/apiClient';
import { profileService } from '../../services/profile/ProfileService';
import toast from 'react-hot-toast';
import styles from '../../styles/admin/AdminProfile.module.scss';

interface ProfileData {
  id: number;
  username: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  dateOfBirth: string | null;
  bio: string | null;
  level: string;
  trustScore: number;
  roleName: string;
  createdAt: string;
}

export default function AdminProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    fullName: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dateOfBirth: '',
    bio: ''
  });

  // Load profile
  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const loadProfile = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/users/me`); // ← Dùng endpoint /me để lấy thông tin user hiện tại

      const data = res.data;
      setProfile(data);
      
      // Set form data
      setEditForm({
        fullName: data.fullName || '',
        gender: data.gender || 'MALE',
        dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
        bio: data.bio || ''
      });
    } catch (err) {
      toast.error('Không tải được thông tin hồ sơ');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user?.id) return;

    setSaving(true);
    try {
      await apiClient.put(`/api/users/me`, editForm); // ← Dùng endpoint /me để update
      toast.success('Cập nhật hồ sơ thành công!');
      setEditing(false);
      await loadProfile();
      await refreshUser?.(); // Refresh user trong AuthContext
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  };

 const avatarUrl = profile?.avatarUrl 
  ? profileService.buildAvatarUrl(profile.avatarUrl)
  : null; // để fallback hiện chữ cái đầu

  if (loading) {
    return (
      <div className={styles.loadingOverlay}>
        <div className={styles.loadingSpinner}></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={styles.mainWrapper}>
        <div className={styles.container}>
          <div className={styles.errorBox}>
            <i className="fa-solid fa-exclamation-triangle"></i>
            <p>Không tìm thấy thông tin hồ sơ</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.mainWrapper}>
      <div className={styles.container}>
        
        {/* Header */}
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>
            <i className="fa-solid fa-user"></i> Hồ sơ của tôi
          </h1>
          <p className={styles.pageSubtitle}>Quản lý thông tin cá nhân và cài đặt tài khoản</p>
        </div>

        {/* Profile Card */}
        <div className={styles.profileCard}>
          
        {/* Avatar Section */}
{/* Avatar Section – ĐÃ FIX 100% */}
<div className={styles.avatarSection}>
  <div className={styles.avatarWrapper}>
    {avatarUrl ? (
      <img 
        src={avatarUrl}
        alt={profile.fullName || profile.username}
        className={styles.avatarImage}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
          e.currentTarget.nextElementSibling?.classList.remove('hidden');
        }}
      />
    ) : null}
    
    {/* Fallback: hiện chữ cái đầu */}
    <div className={`${styles.avatarFallback} ${avatarUrl ? 'hidden' : ''}`}>
      {getInitials(profile.fullName || profile.username)}
    </div>
  </div>

  {/* Input file ẩn */}
 {/* Input file ẩn – ĐÃ SỬA HOÀN CHỈNH, KHÔNG LỖI CÚ PHÁP NỮA! */}
<input
  type="file"
  id="avatarUpload"
  accept="image/*"
  style={{ display: 'none' }}
  onChange={async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      toast.error('Chỉ chấp nhận file ảnh!');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ảnh không được quá 5MB!');
      return;
    }

    const formData = new FormData();
    formData.append('avatarFile', file);

    try {
      toast.loading('Đang tải ảnh lên...', { id: 'avatar' });

      const res = await apiClient.postForm('/api/users/me/avatar', formData);

  if (res.status === 200) {
  toast.success('Cập nhật ảnh thành công!', { id: 'avatar' });

  const newAvatarUrl = res.data?.data?.avatarUrl || res.data?.avatarUrl;

  if (newAvatarUrl && profile) {
    setProfile({ ...profile, avatarUrl: newAvatarUrl });

    // CẬP NHẬT localStorage
    if (user) {
      localStorage.setItem('user', JSON.stringify({ ...user, avatarUrl: newAvatarUrl }));
    }

    // SIÊU QUAN TRỌNG: KÍCH HOẠT EVENT ĐỂ TOPBAR ĐỌI LIỀN!
    window.dispatchEvent(new Event('storage'));
  }

  await loadProfile();
}
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload thất bại!', { id: 'avatar' });
    }
  }}
/>

{/* Nút đổi ảnh */}
<label htmlFor="avatarUpload" className={styles.changeAvatarBtn}>
  <i className="fa-solid fa-camera"></i>
  Đổi ảnh đại diện
</label>

</div>
          {/* Info Section */}
          <div className={styles.infoSection}>
            
            {/* Account Info */}
            <div className={styles.infoGroup}>
              <h3 className={styles.groupTitle}>
                <i className="fa-solid fa-id-card"></i> Thông tin tài khoản
              </h3>
              
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <label>Username</label>
                  <div className={styles.valueBox}>@{profile.username}</div>
                </div>

                <div className={styles.infoItem}>
                  <label>Email</label>
                  <div className={styles.valueBox}>{profile.email}</div>
                </div>

                <div className={styles.infoItem}>
                  <label>Vai trò</label>
                  <div className={`${styles.roleBadge} ${styles[`role${profile.roleName}`]}`}>
                    {profile.roleName}
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <label>Level</label>
                  <div className={styles.levelBadge}>{profile.level}</div>
                </div>

                <div className={styles.infoItem}>
                  <label>Trust Score</label>
                  <div className={styles.trustScore}>{profile.trustScore}</div>
                </div>

                <div className={styles.infoItem}>
                  <label>Tham gia</label>
                  <div className={styles.valueBox}>
                    {new Date(profile.createdAt).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              </div>
            </div>

            {/* Personal Info */}
            <div className={styles.infoGroup}>
              <div className={styles.groupHeader}>
                <h3 className={styles.groupTitle}>
                  <i className="fa-solid fa-user-circle"></i> Thông tin cá nhân
                </h3>
                
                {!editing ? (
                  <button 
                    onClick={() => setEditing(true)} 
                    className={styles.editBtn}
                  >
                    <i className="fa-solid fa-pen"></i> Chỉnh sửa
                  </button>
                ) : (
                  <div className={styles.editActions}>
                    <button 
                      onClick={() => {
                        setEditing(false);
                        setEditForm({
                          fullName: profile.fullName || '',
                          gender: profile.gender || 'MALE',
                          dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.split('T')[0] : '',
                          bio: profile.bio || ''
                        });
                      }} 
                      className={styles.cancelBtn}
                      disabled={saving}
                    >
                      Hủy
                    </button>
                    <button 
                      onClick={handleSave} 
                      className={styles.saveBtn}
                      disabled={saving}
                    >
                      {saving ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin"></i> Đang lưu...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check"></i> Lưu
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {!editing ? (
                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <label>Họ tên</label>
                    <div className={styles.valueBox}>
                      {profile.fullName || <em className={styles.emptyText}>Chưa cập nhật</em>}
                    </div>
                  </div>

                  <div className={styles.infoItem}>
                    <label>Giới tính</label>
                    <div className={styles.valueBox}>
                      {profile.gender === 'MALE' && 'Nam'}
                      {profile.gender === 'FEMALE' && 'Nữ'}
                      {profile.gender === 'OTHER' && 'Khác'}
                      {!profile.gender && <em className={styles.emptyText}>Chưa cập nhật</em>}
                    </div>
                  </div>

                  <div className={styles.infoItem}>
                    <label>Ngày sinh</label>
                    <div className={styles.valueBox}>
                      {profile.dateOfBirth 
                        ? new Date(profile.dateOfBirth).toLocaleDateString('vi-VN')
                        : <em className={styles.emptyText}>Chưa cập nhật</em>
                      }
                    </div>
                  </div>

                  <div className={`${styles.infoItem} ${styles.fullWidth}`}>
                    <label>Giới thiệu</label>
                    <div className={styles.valueBox}>
                      {profile.bio || <em className={styles.emptyText}>Chưa cập nhật</em>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={styles.editGrid}>
                  <div className={styles.formGroup}>
                    <label>Họ tên</label>
                    <input
                      type="text"
                      value={editForm.fullName}
                      onChange={e => setEditForm({...editForm, fullName: e.target.value})}
                      placeholder="Nguyễn Văn A"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Giới tính</label>
                    <select
                      value={editForm.gender}
                      onChange={e => setEditForm({...editForm, gender: e.target.value as any})}
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Ngày sinh</label>
                    <input
                      type="date"
                      value={editForm.dateOfBirth}
                      onChange={e => setEditForm({...editForm, dateOfBirth: e.target.value})}
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                    <label>Giới thiệu</label>
                    <textarea
                      rows={4}
                      value={editForm.bio}
                      onChange={e => setEditForm({...editForm, bio: e.target.value})}
                      placeholder="Giới thiệu ngắn gọn về bạn..."
                    />
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}