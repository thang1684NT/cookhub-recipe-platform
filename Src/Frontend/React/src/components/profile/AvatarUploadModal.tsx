// src/components/profile/AvatarUploadModal.tsx

import { useState, useRef } from 'react';
import { profileService } from '../../services/profile/ProfileService';
import { useToast } from '../../hooks/useToast';
import styles from '../../styles/profile/AvatarUploadModal.module.scss';

interface AvatarUploadModalProps {
    currentAvatarUrl: string | null;
    onClose: () => void;
    onUploadSuccess: () => void;
}

export default function AvatarUploadModal({
    currentAvatarUrl,
    onClose,
    onUploadSuccess
}: AvatarUploadModalProps) {
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showSuccess, showError } = useToast();

    const handleEditClick = () => {
        fileInputRef.current?.click();
    };

    const handleViewClick = () => {
        if (currentAvatarUrl) {
            window.open(currentAvatarUrl, '_blank');
        } else {
            showError('Chưa có ảnh đại diện để xem');
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            showError('Vui lòng chọn file ảnh hợp lệ');
            return;
        }

        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            showError('Kích thước file không được vượt quá 5MB');
            return;
        }

        setIsUploading(true);

        try {
            const result = await profileService.uploadAvatar(file);

            if (result.status === 200) {
                showSuccess('Cập nhật ảnh đại diện thành công!');
                onUploadSuccess();
            } else {
                showError(result.message || 'Upload thất bại. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Upload avatar error:', error);
            showError('Có lỗi xảy ra. Vui lòng thử lại sau.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className={styles.avatarPopupOverlay}
            onClick={handleOverlayClick}
        >
            <div className={styles.avatarPopupContent}>
                <h3 className={styles.popupTitle}>Ảnh đại diện</h3>

                <div className={styles.popupActions}>
                    <button
                        className={`${styles.popupBtn} ${styles.primary}`}
                        onClick={handleEditClick}
                        disabled={isUploading}
                    >
                        {isUploading ? (
                            <>
                                <i className="fa-solid fa-spinner fa-spin"></i>
                                Đang tải lên...
                            </>
                        ) : (
                            <>
                                <i className="fa-solid fa-edit"></i>
                                Chỉnh sửa ảnh
                            </>
                        )}
                    </button>

                    <button
                        className={styles.popupBtn}
                        onClick={handleViewClick}
                        disabled={isUploading || !currentAvatarUrl}
                    >
                        <i className="fa-solid fa-eye"></i>
                        Xem ảnh
                    </button>

                    <button
                        className={styles.popupBtn}
                        onClick={onClose}
                        disabled={isUploading}
                    >
                        <i className="fa-solid fa-times"></i>
                        Đóng
                    </button>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                />
            </div>
        </div>
    );
}