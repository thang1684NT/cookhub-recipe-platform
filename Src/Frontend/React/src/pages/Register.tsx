import { useState, useRef, useEffect } from 'react';
import { apiClient } from '../services/apiClient';
import { ChefHat } from 'lucide-react';
import styles from '../styles/Login.module.scss';

interface FormData {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    fullName: string;
    gender: string;
    dateOfBirth: string;
    bio: string;
}

interface ValidationErrors {
    [key: string]: string;
}

const Register = () => {
    const [formData, setFormData] = useState<FormData>({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        fullName: '',
        gender: '',
        dateOfBirth: '',
        bio: ''
    });

    const [errors, setErrors] = useState<ValidationErrors>({});
    const [alertMessage, setAlertMessage] = useState<{ message: string; type: 'success' | 'error' }>({
        message: '',
        type: 'error'
    });
    const [isLoading, setIsLoading] = useState(false);
    const [showRegisterForm, setShowRegisterForm] = useState(true);
    const [userEmail, setUserEmail] = useState('');
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [resendCountdown, setResendCountdown] = useState(0);
    const [isVerifying, setIsVerifying] = useState(false);
    const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);
    const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        // Handle external auth callback
        const urlParams = new URLSearchParams(window.location.search);
        const accessToken = urlParams.get('accessToken');
        const refreshToken = urlParams.get('refreshToken');
        const refreshTokenExpiry = urlParams.get('refreshTokenExpiry');
        const provider = urlParams.get('provider');
        const error = urlParams.get('error');
        const errorMessage = urlParams.get('errorMessage');

        if (error) {
            const displayMessage = errorMessage ? decodeURIComponent(errorMessage) : 'Đăng nhập thất bại';
            showAlert(displayMessage, 'error');
            window.history.replaceState({}, '', window.location.pathname);
        } else if (accessToken && refreshToken && refreshTokenExpiry) {
            try {
                localStorage.setItem('accessToken', accessToken);
                localStorage.setItem('refreshToken', refreshToken);
                localStorage.setItem('refreshTokenExpiry', refreshTokenExpiry);
                apiClient.loadFromStoragePublic();

                showAlert(`Đăng nhập ${provider || 'thành công'}! Đang chuyển hướng...`, 'success');
                window.history.replaceState({}, '', window.location.pathname);

                setTimeout(() => {
                    window.location.href = window.location.pathname + '?page=home';
                }, 1000);
            } catch (err) {
                console.error('External auth error:', err);
                showAlert('Đăng nhập thất bại, vui lòng thử lại.', 'error');
            }
        }
    }, []);

    const showAlert = (message: string, type: 'success' | 'error') => {
        setAlertMessage({ message, type });
        setTimeout(() => {
            setAlertMessage({ message: '', type: 'error' });
        }, 5000);
    };

    const clearErrors = () => {
        setErrors({});
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handlePasswordToggle = (fieldName: string) => {
        const input = document.getElementById(fieldName) as HTMLInputElement;
        if (input) {
            input.type = input.type === 'password' ? 'text' : 'password';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        clearErrors();

        // Validate required fields
        if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword || !formData.fullName) {
            showAlert('Vui lòng điền đầy đủ các trường bắt buộc', 'error');
            return;
        }

        setIsLoading(true);
        try {
            const response = await apiClient.register(formData);

            if (response.status === 200 && response.data) {
                setUserEmail(formData.email);
                showAlert('Đăng ký thành công! Vui lòng kiểm tra email để xác thực.', 'success');

                setTimeout(() => {
                    setShowRegisterForm(false);
                    setOtpCode(['', '', '', '', '', '']);
                    setResendCountdown(60);
                    startResendTimer();
                    setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
                }, 1500);
            } else {
                handleRegistrationError(response);
            }
        } catch (error) {
            console.error('Registration error:', error);
            showAlert('Không thể kết nối đến máy chủ. Vui lòng thử lại.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegistrationError = (errorData: any) => {
        clearErrors();

        if (errorData.status === 422 && errorData.errors) {
            const fieldMapping: { [key: string]: string } = {
                'Username': 'username',
                'Email': 'email',
                'Password': 'password',
                'ConfirmPassword': 'confirmPassword',
                'FullName': 'fullName',
                'Gender': 'gender',
                'DateOfBirth': 'dateOfBirth',
                'Bio': 'bio'
            };

            const newErrors: ValidationErrors = {};
            Object.keys(errorData.errors).forEach(backendField => {
                const frontendField = fieldMapping[backendField] || backendField.charAt(0).toLowerCase() + backendField.slice(1);
                const errorMessages = errorData.errors[backendField];
                if (errorMessages && errorMessages.length > 0) {
                    newErrors[frontendField] = errorMessages[0];
                }
            });
            setErrors(newErrors);
            showAlert('Vui lòng kiểm tra lại thông tin đăng ký', 'error');
            return;
        }

        if (errorData.status === 400) {
            const message = errorData.message || 'Đăng ký thất bại';
            const newErrors: ValidationErrors = {};

            if (message.toLowerCase().includes('email') || message.includes('Email already exists')) {
                newErrors['email'] = message;
            } else if (message.toLowerCase().includes('username') || message.includes('user already exists')) {
                newErrors['username'] = message;
            }

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
            }
            showAlert(message, 'error');
            return;
        }

        showAlert(errorData.message || 'Đăng ký thất bại', 'error');
    };

    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return;

        const newOtp = [...otpCode];
        newOtp[index] = value.slice(-1);
        setOtpCode(newOtp);

        if (value && index < 5) {
            otpInputsRef.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
            otpInputsRef.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').slice(0, 6);
        const digits = pastedData.split('');

        const newOtp = [...otpCode];
        digits.forEach((digit, idx) => {
            if (idx < 6 && /^\d$/.test(digit)) {
                newOtp[idx] = digit;
            }
        });
        setOtpCode(newOtp);

        if (digits.length === 6) {
            otpInputsRef.current[5]?.focus();
        }
    };

    const startResendTimer = () => {
        setResendCountdown(60);
        if (resendTimerRef.current) clearInterval(resendTimerRef.current);

        resendTimerRef.current = setInterval(() => {
            setResendCountdown(prev => {
                if (prev <= 1) {
                    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleVerifyOtp = async () => {
        const otp = otpCode.join('');
        if (otp.length !== 6) {
            showAlert('Vui lòng nhập đầy đủ mã OTP', 'error');
            return;
        }

        setIsVerifying(true);
        try {
            const response = await apiClient.verifyEmail(userEmail, otp);

            if (response.status === 200) {
                showAlert('Xác thực thành công! Đang chuyển hướng...', 'success');

                setTimeout(() => {
                    window.location.href = window.location.pathname + '?page=login';
                }, 2000);
            } else {
                showAlert(response.message || 'Mã OTP không hợp lệ', 'error');
                setOtpCode(['', '', '', '', '', '']);
                otpInputsRef.current[0]?.focus();
            }
        } catch (error) {
            console.error('OTP verification error:', error);
            showAlert('Mã OTP không hợp lệ hoặc đã hết hạn', 'error');
            setOtpCode(['', '', '', '', '', '']);
            otpInputsRef.current[0]?.focus();
        } finally {
            setIsVerifying(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCountdown > 0) return;

        try {
            const response = await apiClient.resendOtp(userEmail);

            if (response.status === 200) {
                showAlert('Mã OTP mới đã được gửi đến email của bạn', 'success');
                setOtpCode(['', '', '', '', '', '']);
                otpInputsRef.current[0]?.focus();
                startResendTimer();
            } else {
                showAlert(response.message || 'Không thể gửi lại mã OTP', 'error');
            }
        } catch (error) {
            console.error('Resend OTP error:', error);
            showAlert('Không thể gửi lại mã OTP. Vui lòng thử lại sau.', 'error');
        }
    };

    const handleBackToRegister = () => {
        setShowRegisterForm(true);
        if (resendTimerRef.current) clearInterval(resendTimerRef.current);
        setOtpCode(['', '', '', '', '', '']);
    };

    const handleGoogleLogin = () => {
        showAlert('Đang chuyển hướng đến Google...', 'success');
        setTimeout(() => {
            apiClient.loginWithGoogle();
        }, 500);
    };

    const handleGitHubLogin = () => {
        showAlert('Đang chuyển hướng đến GitHub...', 'success');
        setTimeout(() => {
            apiClient.loginWithGitHub();
        }, 500);
    };

    const handleSocialLogin = (provider: 'google' | 'github' | 'facebook') => {
        if (provider === 'google') {
            showAlert('Đang chuyển hướng đến Google...', 'success');
            setTimeout(() => apiClient.loginWithGoogle(), 500);
        } else if (provider === 'github') {
            showAlert('Đang chuyển hướng đến GitHub...', 'success');
            setTimeout(() => apiClient.loginWithGitHub(), 500);
        } else if (provider === 'facebook') {
            showAlert('Đang chuyển hướng đến Facebook...', 'success');
            setTimeout(() => apiClient.loginWithFacebook(), 500);
        }
    };

    return (
        <div className={styles.loginContainer}>
            <div className={styles.container}>
                {/* Left Section */}
                <div className={styles.leftSection}>
                    <ChefHat className={styles.logoIcon} size={40} />
                    <div className={styles.logo}>COOKHUB</div>
                    <h2>Tham gia ngay!</h2>
                    <p>Đăng ký để chia sẻ công thức và kết nối với cộng đồng đầu bếp</p>
                    <div className={styles.features}>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Đăng công thức riêng</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Theo dõi đầu bếp yêu thích</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Tham gia thử thách nấu ăn</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Nhận huy hiệu thành tích</span>
                        </div>
                    </div>
                </div>

                {/* Right Section */}
                <div className={styles.rightSection}>
                    {/* Alert Message */}
                    {alertMessage.message && (
                        <div className={`${styles.alert} ${alertMessage.type === 'success' ? styles.alertSuccess : styles.alertError} ${styles.show}`}>
                            {alertMessage.message}
                        </div>
                    )}

                    {/* Register Form */}
                    {showRegisterForm && (
                        <>
                            <div className={styles.formHeader}>
                                <h1>Đăng Ký</h1>
                                <p>Tạo tài khoản miễn phí trong vài giây</p>
                            </div>

                            <form onSubmit={handleSubmit}>
                                {/* Username & Email */}
                                <div className={styles.formRow}>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="username">Tên đăng nhập *</label>
                                        <input
                                            type="text"
                                            id="username"
                                            name="username"
                                            placeholder="chefjohn123"
                                            value={formData.username}
                                            onChange={handleInputChange}
                                            className={errors.username ? styles.error : ''}
                                            required
                                        />
                                        {errors.username && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.username}</div>}
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="email">Email *</label>
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            placeholder="you@example.com"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            className={errors.email ? styles.error : ''}
                                            required
                                        />
                                        {errors.email && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.email}</div>}
                                    </div>
                                </div>

                                {/* Password */}
                                <div className={styles.formRow}>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="password">Mật khẩu *</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="password"
                                                id="password"
                                                name="password"
                                                placeholder="••••••••"
                                                value={formData.password}
                                                onChange={handleInputChange}
                                                className={errors.password ? styles.error : ''}
                                                required
                                                style={{ paddingRight: '45px' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handlePasswordToggle('password')}
                                                style={{
                                                    position: 'absolute',
                                                    right: '10px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    fontSize: '18px',
                                                    color: '#7f8c8d'
                                                }}
                                            >
                                                👁️
                                            </button>
                                        </div>
                                        <div className={styles.passwordRule}>
                                            Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt (ví dụ: !@#$%).
                                        </div>
                                        {errors.password && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.password}</div>}
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="confirmPassword">Xác nhận mật khẩu *</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="password"
                                                id="confirmPassword"
                                                name="confirmPassword"
                                                placeholder="••••••••"
                                                value={formData.confirmPassword}
                                                onChange={handleInputChange}
                                                className={errors.confirmPassword ? styles.error : ''}
                                                required
                                                style={{ paddingRight: '45px' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handlePasswordToggle('confirmPassword')}
                                                style={{
                                                    position: 'absolute',
                                                    right: '10px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    fontSize: '18px',
                                                    color: '#7f8c8d'
                                                }}
                                            >
                                                👁️
                                            </button>
                                        </div>
                                        {errors.confirmPassword && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.confirmPassword}</div>}
                                    </div>
                                </div>

                                {/* Full Name */}
                                <div className={styles.formGroup}>
                                    <label htmlFor="fullName">Họ và tên *</label>
                                    <input
                                        type="text"
                                        id="fullName"
                                        name="fullName"
                                        placeholder="Nguyễn Văn A"
                                        value={formData.fullName}
                                        onChange={handleInputChange}
                                        className={errors.fullName ? styles.error : ''}
                                        required
                                    />
                                    {errors.fullName && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.fullName}</div>}
                                </div>

                                {/* Gender & DOB */}
                                <div className={styles.formRow}>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="gender">Giới tính</label>
                                        <select
                                            id="gender"
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleInputChange}
                                            className={errors.gender ? styles.error : ''}
                                        >
                                            <option value="">Chọn giới tính</option>
                                            <option value="MALE">Nam</option>
                                            <option value="FEMALE">Nữ</option>
                                            <option value="OTHER">Khác</option>
                                        </select>
                                        {errors.gender && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.gender}</div>}
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label htmlFor="dateOfBirth">Ngày sinh</label>
                                        <input
                                            type="date"
                                            id="dateOfBirth"
                                            name="dateOfBirth"
                                            value={formData.dateOfBirth}
                                            onChange={handleInputChange}
                                            className={errors.dateOfBirth ? styles.error : ''}
                                        />
                                        {errors.dateOfBirth && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.dateOfBirth}</div>}
                                    </div>
                                </div>

                                {/* Bio */}
                                <div className={styles.formGroup}>
                                    <label htmlFor="bio">Giới thiệu bản thân</label>
                                    <textarea
                                        id="bio"
                                        name="bio"
                                        placeholder="Tôi là đầu bếp nghiệp dư, đam mê món Việt..."
                                        value={formData.bio}
                                        onChange={handleInputChange}
                                        className={errors.bio ? styles.error : ''}
                                    />
                                    {errors.bio && <div className={`${styles.errorMessage} ${styles.show}`}>{errors.bio}</div>}
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    className={styles.loginBtn}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <span className={styles.spinner}></span>
                                            Đang đăng ký...
                                        </>
                                    ) : (
                                        'Tạo Tài Khoản'
                                    )}
                                </button>

                                {/* Divider */}
                                <div className={styles.divider}>
                                    <span>hoặc</span>
                                </div>

                                {/* Social Login */}
                                <div className={styles.socialLogin}>
                                    <button
                                        type="button"
                                        className={`${styles.socialBtn} ${styles.google}`}
                                        onClick={handleGoogleLogin}
                                        disabled={isLoading}
                                    >
                                        G
                                    </button>
                                    <button
                                        type="button"
                                        className={`${styles.socialBtn} ${styles.facebook}`}
                                        onClick={() => handleSocialLogin('facebook')}
                                        disabled={isLoading}
                                    >
                                        f
                                    </button>
                                    <button
                                        type="button"
                                        className={`${styles.socialBtn} ${styles.github}`}
                                        onClick={handleGitHubLogin}
                                        disabled={isLoading}
                                    >
                                        <svg width="20" height="20" viewBox="0 0 98 96" xmlns="http://www.w3.org/2000/svg">
                                            <path fillRule="evenodd" clipRule="evenodd" d="M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-2.934.324-2.934 4.918 1.058 7.514 5.093 7.514 5.093 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.362C84.006 89.39 98 70.954 98 49.217 98 22 76.161 0 48.854 0z" fill="currentColor" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Login Link */}
                                <div className={styles.signupLink}>
                                    Đã có tài khoản?{' '}
                                    <a
                                        href="/login"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            window.location.href = '/login';
                                        }}
                                    >
                                        Đăng nhập ngay
                                    </a>
                                </div>
                            </form>
                        </>
                    )}

                    {/* OTP Verification Form */}
                    {!showRegisterForm && (
                        <>
                            <div className={styles.formHeader}>
                                <h1>Xác Thực Email</h1>
                                <p>Nhập mã OTP đã được gửi đến email của bạn</p>
                                <p style={{ color: '#C43B15', fontWeight: '600', marginTop: '10px' }}>
                                    {userEmail}
                                </p>
                            </div>

                            <div className={styles.otpInputs}>
                                {otpCode.map((digit, index) => (
                                    <input
                                        key={index}
                                        type="text"
                                        className={styles.otpInput}
                                        maxLength={1}
                                        pattern="[0-9]"
                                        inputMode="numeric"
                                        value={digit}
                                        onChange={(e) => handleOtpChange(index, e.target.value)}
                                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                        onPaste={handleOtpPaste}
                                        ref={(el) => {
                                            if (el) {
                                                otpInputsRef.current[index] = el;
                                            }
                                        }}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                className={styles.loginBtn}
                                onClick={handleVerifyOtp}
                                disabled={isVerifying}
                            >
                                {isVerifying ? (
                                    <>
                                        <span className={styles.spinner}></span>
                                        Đang xác thực...
                                    </>
                                ) : (
                                    'Xác Thực'
                                )}
                            </button>

                            <div className={styles.resendOtp}>
                                <span>Không nhận được mã? </span>
                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={resendCountdown > 0}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#C43B15',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        textDecoration: 'underline',
                                        padding: 0
                                    }}
                                >
                                    Gửi lại
                                </button>
                                {resendCountdown > 0 && <span> ({resendCountdown}s)</span>}
                            </div>

                            <div className={styles.signupLink} style={{ marginTop: '20px' }}>
                                <a
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleBackToRegister();
                                    }}
                                >
                                    ← Quay lại đăng ký
                                </a>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Register;
