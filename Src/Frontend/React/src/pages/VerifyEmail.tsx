import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import styles from "../styles/VerifyEmail.module.scss";

type AlertType = 'success' | 'error' | 'info';

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [otpValues, setOtpValues] = useState<string[]>(['', '', '', '', '', '']);
    const [alert, setAlert] = useState({ message: '', type: '' as AlertType });
    const [isLoading, setIsLoading] = useState(false);
    const [countdown, setCountdown] = useState(0);

    const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Get email from URL params or localStorage
    useEffect(() => {
        const emailParam = searchParams.get('email');
        const storedEmail = localStorage.getItem('pendingVerificationEmail');
        const finalEmail = emailParam || storedEmail || '';

        if (!finalEmail) {
            showAlert('Không tìm thấy email. Vui lòng đăng nhập lại.', 'error');
            setTimeout(() => navigate('/login'), 2000);
            return;
        }

        setEmail(finalEmail);
        localStorage.setItem('pendingVerificationEmail', finalEmail);

        // Show message from URL if exists
        const message = searchParams.get('message');
        if (message) {
            showAlert(decodeURIComponent(message), 'info');
        }

        // Auto send OTP if not from register
        const fromSource = searchParams.get('from');
        if (fromSource !== 'register') {
            handleAutoSendOtp(finalEmail);
        } else {
            showAlert('Mã OTP đã được gửi!', 'success');
            setCountdown(60);
        }
    }, [searchParams, navigate]);

    // Countdown timer
    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleAutoSendOtp = async (emailAddress: string) => {
        showAlert('Đang gửi mã OTP...', 'info');

        try {
            const result = await apiClient.post('/api/auth/resend-otp',
                { Email: emailAddress },
                { skipAuth: true }
            );

            if (result.status === 200) {
                showAlert('Mã OTP đã được gửi!', 'success');
                setCountdown(60);
            } else {
                showAlert(result.message || 'Không thể gửi mã OTP.', 'error');
            }
        } catch (error) {
            console.error('Auto send OTP error:', error);
            showAlert('Không thể gửi mã OTP. Vui lòng nhấn "Gửi lại mã".', 'error');
        }
    };

    const showAlert = (message: string, type: AlertType = 'error') => {
        setAlert({ message, type });
        setTimeout(() => setAlert({ message: '', type: '' as AlertType }), 5000);
    };

    const handleOtpChange = (index: number, value: string) => {
        // Only allow digits
        if (value && !/^\d$/.test(value)) return;

        const newOtpValues = [...otpValues];
        newOtpValues[index] = value;
        setOtpValues(newOtpValues);

        // Auto focus next input
        if (value && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
            otpInputRefs.current[index - 1]?.focus();
        }

        if (e.key === 'ArrowLeft' && index > 0) {
            otpInputRefs.current[index - 1]?.focus();
        }

        if (e.key === 'ArrowRight' && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);

        const newOtpValues = [...otpValues];
        pastedData.split('').forEach((char, i) => {
            if (i < 6) {
                newOtpValues[i] = char;
            }
        });

        setOtpValues(newOtpValues);

        // Focus last filled input or last input
        const focusIndex = Math.min(pastedData.length, 5);
        otpInputRefs.current[focusIndex]?.focus();
    };

    const getOtpCode = () => otpValues.join('');

    const clearOtp = () => {
        setOtpValues(['', '', '', '', '', '']);
        otpInputRefs.current[0]?.focus();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const otpCode = getOtpCode();
        if (otpCode.length !== 6) {
            showAlert('Vui lòng nhập đủ 6 chữ số mã OTP', 'error');
            return;
        }

        setIsLoading(true);

        try {
            const result = await apiClient.verifyEmail(email, otpCode);

            if (result.status === 200) {
                showAlert('Xác nhận email thành công! Đang chuyển...', 'success');
                localStorage.removeItem('pendingVerificationEmail');

                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            } else {
                showAlert(result.message || 'Mã OTP không đúng hoặc đã hết hạn', 'error');
                clearOtp();
            }
        } catch (error) {
            console.error('Verify email error:', error);
            showAlert('Có lỗi xảy ra. Vui lòng thử lại.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (countdown > 0) return;

        setIsLoading(true);

        try {
            const result = await apiClient.resendOtp(email);

            if (result.status === 200) {
                showAlert('Đã gửi lại mã OTP!', 'success');
                clearOtp();
                setCountdown(60);
            } else {
                showAlert(result.message || 'Không thể gửi lại mã.', 'error');
            }
        } catch (error) {
            console.error('Resend OTP error:', error);
            showAlert('Có lỗi xảy ra. Vui lòng thử lại.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.verifyEmailContainer}>
            <div className={styles.container}>
                {/* Left Section */}
                <div className={styles.leftSection}>
                    <div className={styles.logoIcon}>🍳</div>
                    <div className={styles.logo}>COOKHUB</div>
                    <div className={styles.verificationIllustration}>📧</div>
                    <h2>Xác Nhận Email</h2>
                    <p>
                        Chúng tôi đã gửi mã xác nhận đến email của bạn.
                        Vui lòng kiểm tra hộp thư và nhập mã để hoàn tất đăng ký.
                    </p>
                </div>

                {/* Right Section */}
                <div className={styles.rightSection}>
                    <div className={styles.formHeader}>
                        <h1>Nhập Mã Xác Nhận</h1>
                        <p>Mã OTP gồm 6 chữ số đã được gửi đến email của bạn</p>
                    </div>

                    <div className={styles.emailDisplay}>
                        Email: <strong>{email || 'Loading...'}</strong>
                    </div>

                    {/* Alert */}
                    {alert.message && (
                        <div className={`${styles.alert} ${styles[`alert${alert.type.charAt(0).toUpperCase() + alert.type.slice(1)}`]} ${styles.show}`}>
                            {alert.message}
                        </div>
                    )}

                    <div className={styles.infoBox}>
                        💡 Mã xác nhận có hiệu lực trong <strong>5 phút</strong>.
                        Vui lòng kiểm tra cả thư mục spam nếu không thấy email.
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className={styles.formGroup}>
                            <label>Mã OTP (6 chữ số)</label>
                            <div className={styles.otpInputContainer}>
                                {otpValues.map((value, index) => (
                                    <input
                                        key={index}
                                        ref={(el) => {
                                            otpInputRefs.current[index] = el;
                                        }}
                                        type="text"
                                        className={styles.otpInput}
                                        maxLength={1}
                                        value={value}
                                        onChange={(e) => handleOtpChange(index, e.target.value)}
                                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                        onPaste={index === 0 ? handleOtpPaste : undefined}
                                        disabled={isLoading}
                                    />
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            className={styles.verifyBtn}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Đang xác nhận...' : 'Xác Nhận'}
                        </button>

                        <div className={styles.resendSection}>
                            <span>Không nhận được mã?</span>
                            <button
                                type="button"
                                className={styles.resendBtn}
                                onClick={handleResendOtp}
                                disabled={countdown > 0 || isLoading}
                            >
                                Gửi lại mã
                            </button>

                            {countdown > 0 && (
                                <div className={styles.countdownText}>
                                    Bạn có thể gửi lại sau <span className={styles.countdown}>{countdown}</span> giây
                                </div>
                            )}
                        </div>

                        <div className={styles.backToLogin}>
                            <a onClick={() => navigate('/login')}>← Quay lại đăng nhập</a>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}