import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { ChefHat } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import styles from "../styles/Login.module.scss";

export default function Login() {
    const [usernameOrEmail, setUsernameOrEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({ username: '', password: '' });
    const [alert, setAlert] = useState({ message: '', type: '' });
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { login, isAuthenticated, loginWithGoogle, loginWithGitHub, refreshUser } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            redirectToRole();
            return;
        }
        // Xử lý external auth callback (Google/GitHub)
        handleExternalAuthCallback();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated]);

    const redirectToRole = () => {
        const roleId = apiClient.decodeTokenRole();
        const route = apiClient.getRouteByRole(roleId || 3);
        navigate(route, { replace: true });
    };

    const handleExternalAuthCallback = () => {
        const urlParams = new URLSearchParams(window.location.search);
        const accessToken = urlParams.get('accessToken');
        const refreshToken = urlParams.get('refreshToken')?.replace(/ /g, '+');
        const refreshTokenExpiry = urlParams.get('refreshTokenExpiry');
        const provider = urlParams.get('provider');
        const error = urlParams.get('error');
        const errorMessage = urlParams.get('errorMessage');

        if (error) {
            let displayMessage = 'Đăng nhập thất bại';
            if (errorMessage) {
                displayMessage = decodeURIComponent(errorMessage);
            }
            showAlert(displayMessage, 'error');
            window.history.replaceState({}, '', '/login');
            return;
        }

        if (accessToken && refreshToken && refreshTokenExpiry) {
            try {
                apiClient.persistTokens(accessToken, refreshToken, refreshTokenExpiry);
                apiClient.loadFromStoragePublic();
                refreshUser();

                showAlert(`Đăng nhập ${provider || 'external'} thành công! Đang chuyển hướng...`, 'success');

                setTimeout(() => {
                    redirectToRole();
                }, 1000);
            } catch (error) {
                console.error('Lỗi khi xử lý external auth:', error);
                showAlert('Đăng nhập thất bại, vui lòng thử lại.', 'error');
                window.history.replaceState({}, '', '/login');
            }
        }
    };

    const showAlert = (message: string, type: 'success' | 'error' = 'error') => {
        setAlert({ message, type });
        setTimeout(() => setAlert({ message: '', type: '' }), 5000);
    };

    const validateForm = (): boolean => {
        let isValid = true;
        const newErrors = { username: '', password: '' };

        if (!usernameOrEmail.trim()) {
            newErrors.username = 'Vui lòng nhập email hoặc tên đăng nhập';
            isValid = false;
        }

        if (!password.trim()) {
            newErrors.password = 'Vui lòng nhập mật khẩu';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsLoading(true);
        setAlert({ message: '', type: '' });

        try {
            const result = await login(usernameOrEmail.trim(), password);

            if (result.status === 200 && result.data && result.data.user) {
                showAlert('Đăng nhập thành công! Đang chuyển hướng...', 'success');

                setTimeout(() => {
                    redirectToRole();
                }, 1000);
            } else {
                if (result.message && result.message.includes('Email chưa được xác minh')) {
                    showAlert('Email chưa được xác minh. Đang chuyển đến trang xác nhận...', 'error');

                    localStorage.setItem('pendingVerificationEmail', usernameOrEmail.trim());

                    setTimeout(() => {
                        navigate(`/verify-email?email=${encodeURIComponent(usernameOrEmail.trim())}&autoSend=true`, { replace: true });
                    }, 1500);
                } else {
                    showAlert(result.message || 'Đăng nhập thất bại', 'error');
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            showAlert('Có lỗi xảy ra. Vui lòng thử lại sau.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSocialLogin = (provider: 'google' | 'github' | 'facebook') => {
        if (provider === 'google') {
            showAlert('Đang chuyển hướng đến Google...', 'success');
            setTimeout(() => loginWithGoogle(), 500);
        } else if (provider === 'github') {
            showAlert('Đang chuyển hướng đến GitHub...', 'success');
            setTimeout(() => loginWithGitHub(), 500);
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
                    <h2>Chào mừng bạn!</h2>
                    <p>Khám phá hàng ngàn công thức nấu ăn tuyệt vời từ khắp nơi trên thế giới</p>
                    <div className={styles.features}>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Công thức nấu ăn độc quyền</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Lưu công thức yêu thích</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Cộng đồng đầu bếp</span>
                        </div>
                        <div className={styles.feature}>
                            <div className={styles.featureIcon}>✓</div>
                            <span>Hướng dẫn video chi tiết</span>
                        </div>
                    </div>
                </div>

                {/* Right Section */}
                <div className={styles.rightSection}>
                    <div className={styles.formHeader}>
                        <h1>Đăng Nhập</h1>
                        <p>Vào tài khoản của bạn để tiếp tục</p>
                    </div>

                    {alert.message && (
                        <div className={`${styles.alert} ${alert.type === 'success' ? styles.alertSuccess : styles.alertError} ${styles.show}`}>
                            {alert.message}
                        </div>
                    )}

                    <div>
                        <div className={styles.formGroup}>
                            <label htmlFor="usernameOrEmail">Email hoặc Tên đăng nhập</label>
                            <input
                                type="text"
                                id="usernameOrEmail"
                                value={usernameOrEmail}
                                onChange={(e) => {
                                    setUsernameOrEmail(e.target.value);
                                    setErrors({ ...errors, username: '' });
                                }}
                                placeholder="email@example.com hoặc username"
                                disabled={isLoading}
                            />
                            {errors.username && (
                                <div className={`${styles.errorMessage} ${styles.show}`}>{errors.username}</div>
                            )}
                        </div>

                        <div className={styles.formGroup}>
                            <label htmlFor="password">Mật khẩu</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setErrors({ ...errors, password: '' });
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            handleSubmit(e);
                                        }
                                    }}
                                    placeholder="••••••••"
                                    style={{ paddingRight: '45px' }}
                                    disabled={isLoading}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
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
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                            {errors.password && (
                                <div className={`${styles.errorMessage} ${styles.show}`}>{errors.password}</div>
                            )}
                        </div>

                        <div className={styles.formOptions}>
                            <a href="/forgot-password" className={styles.forgotPassword}>
                                Quên mật khẩu?
                            </a>
                        </div>

                        <button
                            type="button"
                            className={styles.loginBtn}
                            disabled={isLoading}
                            onClick={handleSubmit}
                        >
                            {isLoading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
                        </button>

                        <div className={styles.divider}>
                            <span>hoặc</span>
                        </div>

                        <div className={styles.socialLogin}>
                            <button
                                type="button"
                                className={`${styles.socialBtn} ${styles.google}`}
                                onClick={() => handleSocialLogin('google')}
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
                                onClick={() => handleSocialLogin('github')}
                                disabled={isLoading}
                            >
                                <svg width="20" height="20" viewBox="0 0 98 96" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-2.934.324-2.934 4.918 1.058 7.514 5.093 7.514 5.093 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.362C84.006 89.39 98 70.954 98 49.217 98 22 76.161 0 48.854 0z" fill="currentColor" />
                                </svg>
                            </button>
                        </div>

                        <div className={styles.signupLink}>
                            Chưa có tài khoản?{' '}
                            <a
                                href="/register"
                                onClick={(e) => {
                                    e.preventDefault();
                                    navigate('/register');
                                }}
                            >
                                Đăng ký ngay
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}