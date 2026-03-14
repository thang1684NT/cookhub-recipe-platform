// src/components/profile/EditProfileForm.tsx

import { useState, useEffect } from 'react';
import { profileService, type User, type UpdateProfileData } from '../../services/profile/ProfileService';
import { useToast } from '../../hooks/useToast';
import styles from '../../styles/profile/EditProfileForm.module.scss';

interface EditProfileFormProps {
    user: User;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function EditProfileForm({ user, onSuccess, onCancel }: EditProfileFormProps) {
    const [formData, setFormData] = useState<UpdateProfileData>({
        fullName: '',
        username: '',
        gender: '',
        dateOfBirth: null,
        bio: ''
    });
    const { showSuccess, showError } = useToast();
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [bioLength, setBioLength] = useState(0);

    useEffect(() => {
        // Load user data into form
        setFormData({
            fullName: user.fullName || '',
            username: user.username || '',
            gender: user.gender || '',
            dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split('T')[0] : null,
            bio: user.bio || ''
        });
        setBioLength((user.bio || '').length);
    }, [user]);

    const clearError = (field: string) => {
        setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const handleChange = (field: keyof UpdateProfileData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        clearError(field);

        if (field === 'bio') {
            setBioLength(value.length);
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Vui lòng nhập họ và tên';
        } else if (formData.fullName.trim().length < 2) {
            newErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự';
        }

        if (!formData.username.trim()) {
            newErrors.username = 'Vui lòng nhập tên người dùng';
        } else if (formData.username.trim().length < 3) {
            newErrors.username = 'Tên người dùng phải có ít nhất 3 ký tự';
        } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
            newErrors.username = 'Tên người dùng chỉ được chứa chữ cái, số và dấu gạch dưới';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsSubmitting(true);

        try {
            const result = await profileService.updateProfile(formData);

            if (result.status === 200) {
                showSuccess('Cập nhật thông tin thành công!');
                onSuccess();
            } else if (result.status === 422 && result.errors) {
                // Lỗi validate chuẩn (có errors object)
                const backendErrors: Record<string, string> = {};
                Object.entries(result.errors).forEach(([key, messages]) => {
                    if (Array.isArray(messages) && messages.length > 0) {
                        const field = key.toLowerCase().includes('username') ? 'username' :
                            key.toLowerCase().includes('fullname') ? 'fullName' :
                                key.charAt(0).toLowerCase() + key.slice(1);
                        backendErrors[field] = messages[0];
                    }
                });
                setErrors(backendErrors);
                showError('Vui lòng kiểm tra lại thông tin');

            } else if (result.status === 400 && result.message?.includes('Người dùng đã tồn tại')) {
                setErrors({ username: 'Tên người dùng đã được sử dụng' });
            } else {
                // Các lỗi khác
                const message = result.message || 'Cập nhật thất bại. Vui lòng thử lại.';
                showError(message);
            }
        } catch (error) {
            showError('Có lỗi xảy ra. Vui lòng thử lại sau.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const hasUnsavedChanges = () => {
        return (
            formData.fullName !== (user.fullName || '') ||
            formData.username !== (user.username || '') ||
            formData.gender !== (user.gender || '') ||
            formData.dateOfBirth !== (user.dateOfBirth ? user.dateOfBirth.split('T')[0] : null) ||
            formData.bio !== (user.bio || '')
        );
    };

    const handleCancel = () => {
        if (hasUnsavedChanges()) {
            if (window.confirm('Bạn có thay đổi chưa lưu. Bạn có chắc chắn muốn hủy?')) {
                onCancel();
            }
        } else {
            onCancel();
        }
    };

    return (
        <div className={styles.formContainer}>
            <h2>Chỉnh sửa thông tin cá nhân</h2>
            <p>Cập nhật thông tin hồ sơ của bạn</p>

            <form onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="fullName">
                        Họ và tên <span className={styles.required}>*</span>
                    </label>
                    <input
                        type="text"
                        id="fullName"
                        className={`${styles.formInput} ${errors.fullName ? styles.error : ''}`}
                        value={formData.fullName}
                        onChange={(e) => handleChange('fullName', e.target.value)}
                        disabled={isSubmitting}
                    />
                    {errors.fullName && (
                        <div className={styles.errorMessage}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            {errors.fullName}
                        </div>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="username">
                        Tên người dùng <span className={styles.required}>*</span>
                    </label>
                    <input
                        type="text"
                        id="username"
                        className={`${styles.formInput} ${errors.username ? styles.error : ''}`}
                        value={formData.username}
                        onChange={(e) => handleChange('username', e.target.value)}
                        disabled={isSubmitting}
                    />
                    {errors.username && (
                        <div className={styles.errorMessage}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            {errors.username}
                        </div>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="gender">
                        Giới tính
                    </label>
                    <select
                        id="gender"
                        className={styles.formInput}
                        value={formData.gender}
                        onChange={(e) => handleChange('gender', e.target.value)}
                        disabled={isSubmitting}
                    >
                        <option value="">Chọn giới tính</option>
                        <option value="MALE">Nam</option>
                        <option value="FEMALE">Nữ</option>
                        <option value="OTHER">Khác</option>
                    </select>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="dateOfBirth">
                        Ngày sinh
                    </label>
                    <input
                        type="date"
                        id="dateOfBirth"
                        className={styles.formInput}
                        value={formData.dateOfBirth || ''}
                        onChange={(e) => handleChange('dateOfBirth', e.target.value)}
                        disabled={isSubmitting}
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="bio">
                        Giới thiệu
                    </label>
                    <textarea
                        id="bio"
                        className={`${styles.formInput} ${styles.formTextarea}`}
                        value={formData.bio}
                        onChange={(e) => handleChange('bio', e.target.value)}
                        placeholder="Viết vài dòng giới thiệu về bản thân..."
                        maxLength={500}
                        disabled={isSubmitting}
                    />
                    <div className={styles.characterCount}>
                        {bioLength}/500
                    </div>
                </div>

                <div className={styles.formActions}>
                    <button
                        type="submit"
                        className={styles.btnPrimary}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <i className="fa-solid fa-spinner fa-spin"></i>
                                Đang lưu...
                            </>
                        ) : (
                            <>
                                <i className="fa-solid fa-save"></i>
                                Lưu thay đổi
                            </>
                        )}
                    </button>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={handleCancel}
                        disabled={isSubmitting}
                    >
                        <i className="fa-solid fa-times"></i>
                        Hủy bỏ
                    </button>
                </div>
            </form>
        </div>
    );
}