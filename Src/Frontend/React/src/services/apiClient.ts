// src/services/apiClient.ts

import type { User, LoginResponse, ApiResponse } from '../types/auth.types';
import { cookieManager } from '../utils/cookieManager';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';

const ROLE_ROUTES: Record<number, string> = {
    1: '/home',
    2: '/moderator',
    3: '/admin'
};

class ApiClient {
    private baseURL: string;
    private accessToken: string | null = null;
    private refreshToken: string | null = null;
    private refreshTokenExpiry: string | null = null;

    constructor(baseURL: string) {
        this.baseURL = baseURL;
        this.loadFromStorage();
    }

    private loadFromStorage(): void {
        // Access token from localStorage
        this.accessToken = localStorage.getItem('accessToken');
        // Refresh token + expiry from cookies
        this.refreshToken = cookieManager.getCookie('refreshToken');
        this.refreshTokenExpiry = cookieManager.getCookie('refreshTokenExpiry');
    }

    loadFromStoragePublic(): void {
        this.loadFromStorage();
    }

    private updateStorage(key: string, value: string | null): void {
        if (key === 'refreshToken' || key === 'refreshTokenExpiry') {
            // Store refresh tokens in cookies
            if (value === null) {
                cookieManager.deleteCookie(key);
            } else {
                // For expiry, pass the date; for token, it will expire with browser session
                if (key === 'refreshTokenExpiry') {
                    cookieManager.setCookie(key, value, value);
                } else {
                    cookieManager.setCookie(key, value);
                }
            }
        } else {
            // Store access token and user in localStorage
            if (value === null) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, value);
            }
        }
    }

    private saveTokens(accessToken: string, refreshToken: string, refreshTokenExpiry: string): void {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.refreshTokenExpiry = refreshTokenExpiry;
        this.updateStorage('accessToken', accessToken);
        this.updateStorage('refreshToken', refreshToken);
        this.updateStorage('refreshTokenExpiry', refreshTokenExpiry);
    }

    persistTokens(accessToken: string, refreshToken: string, refreshTokenExpiry: string): void {
        this.saveTokens(accessToken, refreshToken, refreshTokenExpiry);
    }

    decodeTokenRole(): number | null {
        if (!this.accessToken) return null;
        try {
            const payload = JSON.parse(atob(this.accessToken.split('.')[1]));

            // Backend của mày dùng claim "role" chứ không phải cái dài loằng ngoằng
            const role = payload["role"] || payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

            if (!role) return null;

            // Có thể role là string "3" hoặc số 3
            const roleId = parseInt(role, 10);
            return isNaN(roleId) ? null : roleId;

        } catch (e) {
            console.error("Error decoding token:", e);
            return null;
        }
    }

    private clearAuth(): void {
        this.accessToken = null;
        this.refreshToken = null;
        this.refreshTokenExpiry = null;
        localStorage.removeItem('accessToken');
        cookieManager.clearAuthCookies();
    }

    isTokenExpired(): boolean {
        const expiry = this.refreshTokenExpiry;
        return !expiry || new Date(expiry) <= new Date();
    }

    getRouteByRole(roleId: number): string {
        return ROLE_ROUTES[roleId] || '/';
    }

    private async refreshAccessToken(): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseURL}/api/auth/refresh-token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken: this.refreshToken })
            });
            const result = await response.json();

            if (result.status === 200 && result.data) {
                this.saveTokens(
                    result.data.accessToken,
                    result.data.refreshToken,
                    result.data.refreshTokenExpiry
                );
                return true;
            } else {
                this.clearAuth();
                return false;
            }
        } catch (error) {
            console.error('Refresh token error:', error);
            this.clearAuth();
            return false;
        }
    }

    private async fetch<T = any>(
        endpoint: string,
        options: RequestInit & { skipAuth?: boolean; skipRetry?: boolean } = {}
    ): Promise<ApiResponse<T>> {
        const url = `${this.baseURL}${endpoint}`;
        const isFormData = options.body instanceof FormData;
        const headers: Record<string, string> = {};

        if (!isFormData) {
            headers['Content-Type'] = 'application/json';
        }

        if (options.headers && typeof options.headers === 'object' && !Array.isArray(options.headers)) {
            Object.assign(headers, options.headers as Record<string, string>);
        }

        if (this.accessToken && !options.skipAuth) {
            headers['Authorization'] = `Bearer ${this.accessToken}`;
        }

        const config: RequestInit = { ...options, headers };

        try {
            let response = await fetch(url, config);
            const text = await response.text();
            let result: ApiResponse<T>;

            try {
                result = text ? JSON.parse(text) : { status: response.status, data: null };
            } catch (parseError) {
                console.error('JSON parse error:', parseError);
                throw new Error(`Invalid JSON response: ${text.substring(0, 100)}`);
            }

            if (result.status === 401 && this.refreshToken && !options.skipRetry) {
                const refreshed = await this.refreshAccessToken();
                if (refreshed) {
                    headers['Authorization'] = `Bearer ${this.accessToken}`;
                    response = await fetch(url, { ...config, headers });
                    const retryText = await response.text();
                    result = retryText ? JSON.parse(retryText) : { status: response.status, data: null };
                } else {
                    throw new Error('Session expired. Please login again.');
                }
            }

            return result;
        } catch (error) {
            console.error('API fetch error:', error);
            throw error;
        }
    }

    async get<T = any>(endpoint: string, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, { ...options, method: 'GET' });
    }

    async post<T = any>(endpoint: string, data: any, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // Thêm vào trong class ApiClient, cùng chỗ với get, post, put, delete
    async patch<T = any>(endpoint: string, data: any = {}, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, {
            ...options,
            method: 'PATCH',
            body: data ? JSON.stringify(data) : undefined
        });
    }

    async postForm<T = any>(endpoint: string, data: FormData, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, {
            ...options,
            method: 'POST',
            body: data
        });
    }

    async put<T = any>(endpoint: string, data: any, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async putForm<T = any>(endpoint: string, data: FormData, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: data
        });
    }

    async delete<T = any>(endpoint: string, options = {}): Promise<ApiResponse<T>> {
        return this.fetch<T>(endpoint, { ...options, method: 'DELETE' });
    }

    async login(usernameOrEmail: string, password: string): Promise<LoginResponse> {
        this.clearAuth();

        try {
            const result = await this.post<any>('/api/auth/login',
                { usernameOrEmail, password },
                { skipAuth: true }
            );

            if (result.status !== 200 || !result.data?.user) {
                return {
                    status: result.status || 400,
                    message: result.message || 'Đăng nhập thất bại'
                };
            }

            const user = result.data.user;
            const userStatus = user.status?.toUpperCase();

            if (userStatus !== 'ACTIVE') {
                return {
                    status: 403,
                    message: 'Tài khoản không được phép đăng nhập.'
                };
            }

            let roleId = user.roleId;

            // Nếu backend không trả roleId → map từ roleName
            if (!roleId && user.roleName) {
                if (user.roleName === 'ADMIN') roleId = 3;
                else if (user.roleName === 'MODERATOR') roleId = 2;
                else roleId = 1;
            }


            // Nếu vẫn không có → mới decode từ token
            if (!roleId) {
                roleId = this.decodeTokenRole();
            }

            // Chỉ fallback về 2 nếu tất cả đều fail (không bao giờ xảy ra nữa)
            if (!roleId) {
                console.warn('Không xác định được role, mặc định là User');
                roleId = 2;
            }

            const userWithRole = { ...user, roleId };

            this.saveTokens(
                result.data.accessToken,
                result.data.refreshToken,
                result.data.refreshTokenExpiry
            );

            return {
                status: 200,
                message: 'Đăng nhập thành công',
                data: result.data,
                user: userWithRole
            };
        } catch (error) {
            console.error('Login error:', error);
            this.clearAuth();
            return {
                status: 500,
                message: 'Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.'
            };
        }
    }



    async register(registerData: any): Promise<LoginResponse> {
        try {
            const result = await this.post<any>('/api/auth/register',
                registerData,
                { skipAuth: true }
            );

            return result;
        } catch (error) {
            console.error('Register error:', error);
            return {
                status: 500,
                message: 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại.'
            };
        }
    }

    async verifyEmail(email: string, otpCode: string): Promise<ApiResponse<any>> {
        try {
            const result = await this.post<any>('/api/auth/verify-email',
                { Email: email, OtpCode: otpCode },
                { skipAuth: true }
            );

            return result;
        } catch (error) {
            console.error('Verify email error:', error);
            return {
                status: 500,
                message: 'Không thể xác thực email. Vui lòng thử lại.'
            };
        }
    }

    async resendOtp(email: string): Promise<ApiResponse<any>> {
        try {
            const result = await this.post<any>('/api/auth/resend-otp',
                { email },
                { skipAuth: true }
            );

            return result;
        } catch (error) {
            console.error('Resend OTP error:', error);
            return {
                status: 500,
                message: 'Không thể gửi lại mã OTP. Vui lòng thử lại.'
            };
        }
    }

    getUser(): User | null {
        // User not stored in localStorage for security reasons
        // User info should be fetched from API endpoint if needed
        return null;
    }

    logout(): void {
        this.clearAuth();
    }

    isAuthenticated(): boolean {
        return !!this.accessToken && !this.isTokenExpired();
    }

    loginWithGoogle(): void {
        window.location.href = `${this.baseURL}/api/external-auth/google-login`;
    }

    loginWithGitHub(): void {
        window.location.href = `${this.baseURL}/api/external-auth/github-login`;
    }
    loginWithFacebook(): void {
        window.location.href = `${this.baseURL}/api/external-auth/facebook-login`;
    }
}

export const apiClient = new ApiClient(API_BASE_URL);