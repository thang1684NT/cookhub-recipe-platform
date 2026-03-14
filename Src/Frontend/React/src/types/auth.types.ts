// src/types/auth.types.ts

export interface User {
    id: string;
    username: string;
    email: string;
    roleId: number;
    roleName: string;
    status: string;
    fullName?: string;
    avatarUrl?: string;
}

export interface LoginResponse {
    status: number;
    message?: string;
    data?: {
        accessToken: string;
        refreshToken: string;
        refreshTokenExpiry: string;
        user: User;
    };
    user?: User;
    requiresVerification?: boolean;
}

export interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (usernameOrEmail: string, password: string) => Promise<LoginResponse>;
    logout: () => void;
    loginWithGoogle: () => void;
    loginWithGitHub: () => void;
    refreshUser: () => Promise<void>;
}

export interface ApiResponse<T = any> {
    status: number;
    message?: string;
    data?: T;
    errors?: Record<string, string[]>;
}

export interface RegisterData {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    fullName: string;
    gender?: string;
    dateOfBirth?: string;
    bio?: string;
}

export interface RegisterResponse extends ApiResponse {
    requiresVerification?: boolean;
}