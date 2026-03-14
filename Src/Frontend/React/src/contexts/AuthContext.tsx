import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../services/apiClient';
import type { AuthContextType, LoginResponse, User } from '../types/auth.types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Pure function - không cần useCallback
    const mapUserWithRole = (userData: User | null): User | null => {
        if (!userData) return null;
        const tokenRoleId = apiClient.decodeTokenRole();
        const roleId = tokenRoleId ?? userData.roleId ?? 1;
        return { ...userData, roleId };
    };

    const refreshUser = useCallback(async () => {
        apiClient.loadFromStoragePublic();

        if (!apiClient.isAuthenticated()) {
            setUser(null);
            setIsAuthenticated(false);
            return;
        }

        try {
            const response = await apiClient.get<User>('/api/users/me');

            if (response.status === 200 && response.data) {
                setUser(mapUserWithRole(response.data));
                setIsAuthenticated(true);
            } else {
                setUser(null);
                setIsAuthenticated(false);
            }
        } catch (error) {
            setUser(null);
            setIsAuthenticated(false);
        }
    }, []); // Stable reference

    // Chỉ chạy một lần khi mount
    useEffect(() => {
        refreshUser().finally(() => setIsLoading(false));
    }, [refreshUser]);

    const login = useCallback(async (usernameOrEmail: string, password: string): Promise<LoginResponse> => {
        const result = await apiClient.login(usernameOrEmail, password);
        if (result.status === 200 && result.data?.user) {
            setUser(mapUserWithRole(result.data.user));
            setIsAuthenticated(true);
        }
        return result;
    }, []);

    const logout = useCallback(() => {
        apiClient.logout();
        setUser(null);
        setIsAuthenticated(false);
    }, []);

    const contextValue = useMemo<AuthContextType>(() => ({
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
        loginWithGoogle: () => apiClient.loginWithGoogle(),
        loginWithGitHub: () => apiClient.loginWithGitHub(),
        refreshUser
    }), [user, isAuthenticated, isLoading, login, logout, refreshUser]);

    return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};