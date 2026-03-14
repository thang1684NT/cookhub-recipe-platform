import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import styles from "../styles/ForgotPassword.module.scss";

type AlertType = 'success' | 'error';

interface ValidationErrors {
    Email?: string[];
    OtpCode?: string[];
    NewPassword?: string[];
    ConfirmPassword?: string[];
}

export default function ForgotPassword() {
    const [currentStep, setCurrentStep] = useState<1 | 2>(1);
    const [email, setEmail] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [errors, setErrors] = useState({
        email: '',
        otpCode: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [alert, setAlert] = useState({ message: '', type: '' as AlertType });
    const [isLoading, setIsLoading] = useState(false);
    const [resendCountdown, setResendCountdown] = useState(0);

    const navigate = useNavigate();

    // Resend countdown timer
    useEffect(() => {
        if (resendCountdown > 0) {
            const timer = setTimeout(() => {
                setResendCountdown(resendCountdown - 1);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [resendCountdown]);

    const showAlert = (message: string, type: AlertType = 'error') => {
        setAlert({ message, type });
        setTimeout(() => setAlert({ message: '', type: '' as AlertType }), 5000);
    };

    const clearError = (field: keyof typeof errors) => {
        setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const handleValidationErrors = (validationErrors: ValidationErrors) => {
        const fieldMapping: Record<string, keyof typeof errors> = {
            'Email': 'email',
            'OtpCode': 'otpCode',
            'NewPassword': 'newPassword',
            'ConfirmPassword': 'confirmPassword'
        };

        const newErrors = { ...errors };

        Object.entries(validationErrors).forEach(([field, messages]) => {
            const errorField = fieldMapping[field];
            if (errorField && Array.isArray(messages) && messages.length > 0) {
                newErrors[errorField] = messages.join(', ');
            }
        });

        setErrors(newErrors);
    };

    const validateStep1 = (): boolean => {
        if (!email.trim()) {
            setErrors(prev => ({ ...prev, email: 'Vui lòng nhập email' }));
            return false;
        }
        return true;
    };

    const validateStep2 = (): boolean => {
        let isValid = true;
        const newErrors = { ...errors };

        if (!otpCode.trim()) {
            newErrors.otpCode = 'Vui lòng nhập mã OTP';
            isValid = false;
        }

        if (!newPassword.trim()) {
            newErrors.newPassword = 'Vui lòng nhập mật khẩu mới';
            isValid = false;
        }

        if (!confirmPassword.trim()) {
            newErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu';
            isValid = false;
        } else if (newPassword !== confirmPassword) {
            newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleStep1Submit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateStep1()) return;

        setIsLoading(true);
        setAlert({ message: '', type: '' as AlertType });

        try {
            const result = await apiClient.post('/api/auth/forgot-password',
                { email: email.trim() },
                { skipAuth: true }
            );

            if (result.status === 200) {
                showAlert('Mã OTP đã được gửi đến email của bạn!', 'success');
                setCurrentStep(2);
                setResendCountdown(60);
            } else if (result.status === 422 && result.errors) {
                handleValidationErrors(result.errors);
            } else {
                // Kiểm tra email chưa xác minh
                if (result.message && result.message.includes('Email chưa được xác minh')) {
                    showAlert('Email chưa được xác minh. Đang chuyển đến trang xác nhận...', 'error');

                    localStorage.setItem('pendingVerificationEmail', email.trim());

                    setTimeout(() => {
                        navigate(`/verify-email?email=${encodeURIComponent(email.trim())}&message=${encodeURIComponent('Vui lòng xác nhận email trước khi đặt lại mật khẩu')}`);
                    }, 1500);
                } else {
                    showAlert(result.message || 'Có lỗi xảy ra. Vui lòng thử lại.', 'error');
                }
            }
        } catch (error: any) {
            console.error('Forgot password error:', error);

            // Kiểm tra lỗi trong catch block
            if (error.message && error.message.includes('Email chưa được xác minh')) {
                showAlert('Email chưa được xác minh. Đang chuyển đến trang xác nhận...', 'error');

                localStorage.setItem('pendingVerificationEmail', email.trim());

                setTimeout(() => {
                    navigate(`/verify-email?email=${encodeURIComponent(email.trim())}&message=${encodeURIComponent('Vui lòng xác nhận email trước khi đặt lại mật khẩu')}`);
                }, 1500);
            } else {
                showAlert('Có lỗi xảy ra. Vui lòng thử lại sau.', 'error');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleStep2Submit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateStep2()) return;

        setIsLoading(true);
        setAlert({ message: '', type: '' as AlertType });

        try {
            const result = await apiClient.post('/api/auth/verify-reset-password',
                {
                    Email: email.trim(),
                    OtpCode: otpCode.trim(),
                    NewPassword: newPassword,
                    ConfirmPassword: confirmPassword
                },
                { skipAuth: true }
            );

            if (result.status === 200) {
                showAlert('Đặt lại mật khẩu thành công! Đang chuyển đến trang đăng nhập...', 'success');
                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            } else if (result.status === 422 && result.errors) {
                handleValidationErrors(result.errors);
            } else {
                showAlert(result.message || 'Có lỗi xảy ra. Vui lòng thử lại.', 'error');
            }
        } catch (error) {
            console.error('Reset password error:', error);
            showAlert('Có lỗi xảy ra. Vui lòng thử lại sau.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCountdown > 0) return;

        setIsLoading(true);

        try {
            const result = await apiClient.post('/api/auth/forgot-password',
                { email: email.trim() },
                { skipAuth: true }
            );

            if (result.status === 200) {
                showAlert('Mã OTP mới đã được gửi!', 'success');
                setResendCountdown(60);
            } else {
                showAlert(result.message || 'Không thể gửi lại OTP. Vui lòng thử lại.', 'error');
            }
        } catch (error) {
            console.error('Resend OTP error:', error);
            showAlert('Có lỗi xảy ra. Vui lòng thử lại sau.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const backToStep1 = () => {
        setCurrentStep(1);
        setOtpCode('');
        setNewPassword('');
        setConfirmPassword('');
        setErrors({
            email: '',
            otpCode: '',
            newPassword: '',
            confirmPassword: ''
        });
        setResendCountdown(0);
    };

    return (
        <div className={styles.forgotPasswordContainer}>
            <div className={styles.container}>
                {/* Left Section */}
                <div className={styles.leftSection}>
                    <div className={styles.logoIcon}>🍳</div>
                    <div className={styles.logo}>COOKHUB</div>
                    <h2>Quên mật khẩu?</h2>
                    <p>Đừng lo! Chúng tôi sẽ giúp bạn khôi phục lại tài khoản của mình một cách nhanh chóng và an toàn.</p>
                </div>

                {/* Right Section */}
                <div className={styles.rightSection}>
                    <div className={styles.formHeader}>
                        <h1>Đặt lại mật khẩu</h1>
                        <p>Vui lòng làm theo hướng dẫn để đặt lại mật khẩu của bạn</p>
                    </div>

                    {/* Step Indicator */}
                    <div className={styles.stepIndicator}>
                        <div className={`${styles.step} ${currentStep === 1 ? styles.active : styles.completed}`}>1</div>
                        <div className={`${styles.step} ${currentStep === 2 ? styles.active : ''}`}>2</div>
                    </div>

                    {/* Alert */}
                    {alert.message && (
                        <div className={`${styles.alert} ${alert.type === 'success' ? styles.alertSuccess : styles.alertError} ${styles.show}`}>
                            {alert.message}
                        </div>
                    )}

                    {/* Step 1: Email Form */}
                    {currentStep === 1 && (
                        <form onSubmit={handleStep1Submit} className={`${styles.formStep} ${styles.active}`}>
                            <div className={styles.formGroup}>
                                <label htmlFor="email">Email</label>
                                <input
                                    type="email"
                                    id="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        clearError('email');
                                    }}
                                    placeholder="email@example.com"
                                    disabled={isLoading}
                                    className={errors.email ? styles.error : ''}
                                />
                                {errors.email && (
                                    <div className={`${styles.errorMessage} ${styles.show}`}>{errors.email}</div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className={styles.submitBtn}
                                disabled={isLoading}
                            >
                                {isLoading ? 'Đang gửi...' : 'Gửi mã OTP'}
                            </button>

                            <div className={styles.backLink}>
                                <a onClick={() => navigate('/login')}>← Quay lại đăng nhập</a>
                            </div>
                        </form>
                    )}

                    {/* Step 2: Reset Password Form */}
                    {currentStep === 2 && (
                        <form onSubmit={handleStep2Submit} className={`${styles.formStep} ${styles.active}`}>
                            <div className={styles.formGroup}>
                                <label htmlFor="otpCode">Mã OTP</label>
                                <input
                                    type="text"
                                    id="otpCode"
                                    value={otpCode}
                                    onChange={(e) => {
                                        setOtpCode(e.target.value);
                                        clearError('otpCode');
                                    }}
                                    placeholder="Nhập mã OTP từ email"
                                    disabled={isLoading}
                                    className={errors.otpCode ? styles.error : ''}
                                />
                                {errors.otpCode && (
                                    <div className={`${styles.errorMessage} ${styles.show}`}>{errors.otpCode}</div>
                                )}
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="newPassword">Mật khẩu mới</label>
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    id="newPassword"
                                    value={newPassword}
                                    onChange={(e) => {
                                        setNewPassword(e.target.value);
                                        clearError('newPassword');
                                    }}
                                    placeholder="••••••••"
                                    disabled={isLoading}
                                    className={errors.newPassword ? styles.error : ''}
                                />
                                <button
                                    type="button"
                                    className={styles.passwordToggle}
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                >
                                    {showNewPassword ? '🙈' : '👁️'}
                                </button>
                                {errors.newPassword && (
                                    <div className={`${styles.errorMessage} ${styles.show}`}>{errors.newPassword}</div>
                                )}
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="confirmPassword">Xác nhận mật khẩu</label>
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    id="confirmPassword"
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        clearError('confirmPassword');
                                    }}
                                    placeholder="••••••••"
                                    disabled={isLoading}
                                    className={errors.confirmPassword ? styles.error : ''}
                                />
                                <button
                                    type="button"
                                    className={styles.passwordToggle}
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    {showConfirmPassword ? '🙈' : '👁️'}
                                </button>
                                {errors.confirmPassword && (
                                    <div className={`${styles.errorMessage} ${styles.show}`}>{errors.confirmPassword}</div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className={styles.submitBtn}
                                disabled={isLoading}
                            >
                                {isLoading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
                            </button>

                            <div className={styles.resendOtp}>
                                Không nhận được mã? {' '}
                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={resendCountdown > 0 || isLoading}
                                >
                                    Gửi lại
                                </button>
                                {resendCountdown > 0 && (
                                    <span className={styles.timer}> ({resendCountdown}s)</span>
                                )}
                            </div>

                            <div className={styles.backLink}>
                                <a onClick={backToStep1}>← Thay đổi email</a>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}