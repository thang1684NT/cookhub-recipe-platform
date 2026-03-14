// src/components/profile/ChangePasswordForm.tsx

import { useState } from 'react';
import { profileService, type ChangePasswordData } from '../../services/profile/ProfileService';
import { useToast } from '../../hooks/useToast';
import styles from '../../styles/profile/ChangePasswordForm.module.scss';
import { useAuth } from '../../contexts/AuthContext';
interface ChangePasswordFormProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ChangePasswordForm({ onCancel }: ChangePasswordFormProps) {
    const [formData, setFormData] = useState<ChangePasswordData>({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const { showSuccess, showError } = useToast();
    const { logout } = useAuth();
    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
        confirm: false
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const clearError = (field: string) => {
        setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const handleChange = (field: keyof ChangePasswordData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        clearError(field);
    };

    const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
        setShowPassword(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.currentPassword.trim()) {
            newErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
        }

        if (!formData.newPassword.trim()) {
            newErrors.newPassword = 'Vui lòng nhập mật khẩu mới';
        } else if (formData.newPassword.length < 6) {
            newErrors.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự';
        }

        if (!formData.confirmPassword.trim()) {
            newErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới';
        } else if (formData.newPassword !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
        }

        if (formData.currentPassword === formData.newPassword && formData.currentPassword !== '') {
            newErrors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsSubmitting(true);

        try {
            const result = await profileService.changePassword(formData);

            if (result.status === 200) {
                showSuccess('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.');
                // Clear form
                setFormData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                });
                // Call success callback (will logout and redirect)
                setTimeout(() => {
                    logout();
                }, 1000);
            } else if (result.status === 422 && result.errors) {

                const backendErrors: Record<string, string> = {};
                Object.entries(result.errors).forEach(([key, messages]) => {
                    if (Array.isArray(messages) && messages.length > 0) {
                        const field = key.charAt(0).toLowerCase() + key.slice(1);
                        backendErrors[field] = messages[0];
                    }
                });
                setErrors(backendErrors);
                showError('Vui lòng kiểm tra lại thông tin');
            } else if (result.status === 400) {
                setErrors({ currentPassword: result.message || 'Mật khẩu hiện tại không đúng' });
                showError('Mật khẩu hiện tại không đúng');
            } else {
                showError('Có lỗi xảy ra. Vui lòng thử lại sau.');
            }
        } catch (error) {
            console.error('Change password error:', error);
            alert('Có lỗi xảy ra. Vui lòng thử lại sau.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const hasData = () => {
        return formData.currentPassword || formData.newPassword || formData.confirmPassword;
    };

    const handleCancel = () => {
        if (hasData()) {
            if (window.confirm('Bạn có dữ liệu chưa được lưu. Bạn có chắc chắn muốn rời khỏi?')) {
                onCancel();
            }
        } else {
            onCancel();
        }
    };

    return (
        <div className={styles.formContainer}>
            <h2>Đổi mật khẩu</h2>
            <p>Thay đổi mật khẩu để bảo vệ tài khoản của bạn</p>

            <form onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="currentPassword">
                        Mật khẩu hiện tại <span className={styles.required}>*</span>
                    </label>
                    <div className={styles.passwordInputWrapper}>
                        <input
                            type={showPassword.current ? 'text' : 'password'}
                            id="currentPassword"
                            className={`${styles.formInput} ${errors.currentPassword ? styles.error : ''}`}
                            value={formData.currentPassword}
                            onChange={(e) => handleChange('currentPassword', e.target.value)}
                            disabled={isSubmitting}
                        />
                        <button
                            type="button"
                            className={styles.passwordToggle}
                            onClick={() => togglePasswordVisibility('current')}
                        >
                            <i className={`fa-solid ${showPassword.current ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                    </div>
                    {errors.currentPassword && (
                        <div className={styles.errorMessage}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            {errors.currentPassword}
                        </div>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="newPassword">
                        Mật khẩu mới <span className={styles.required}>*</span>
                    </label>
                    <div className={styles.passwordInputWrapper}>
                        <input
                            type={showPassword.new ? 'text' : 'password'}
                            id="newPassword"
                            className={`${styles.formInput} ${errors.newPassword ? styles.error : ''}`}
                            value={formData.newPassword}
                            onChange={(e) => handleChange('newPassword', e.target.value)}
                            disabled={isSubmitting}
                        />
                        <button
                            type="button"
                            className={styles.passwordToggle}
                            onClick={() => togglePasswordVisibility('new')}
                        >
                            <i className={`fa-solid ${showPassword.new ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                    </div>
                    {errors.newPassword && (
                        <div className={styles.errorMessage}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            {errors.newPassword}
                        </div>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="confirmPassword">
                        Xác nhận mật khẩu mới <span className={styles.required}>*</span>
                    </label>
                    <div className={styles.passwordInputWrapper}>
                        <input
                            type={showPassword.confirm ? 'text' : 'password'}
                            id="confirmPassword"
                            className={`${styles.formInput} ${errors.confirmPassword ? styles.error : ''}`}
                            value={formData.confirmPassword}
                            onChange={(e) => handleChange('confirmPassword', e.target.value)}
                            disabled={isSubmitting}
                        />
                        <button
                            type="button"
                            className={styles.passwordToggle}
                            onClick={() => togglePasswordVisibility('confirm')}
                        >
                            <i className={`fa-solid ${showPassword.confirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                    </div>
                    {errors.confirmPassword && (
                        <div className={styles.errorMessage}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            {errors.confirmPassword}
                        </div>
                    )}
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
                                Đang xử lý...
                            </>
                        ) : (
                            <>
                                <i className="fa-solid fa-key"></i>
                                Đổi mật khẩu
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