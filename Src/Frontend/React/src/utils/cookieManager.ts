// src/utils/cookieManager.ts

export const cookieManager = {
    /**
     * Set a cookie with optional expiration
     */
    setCookie(name: string, value: string, expiryDate?: string | Date): void {
        let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

        if (expiryDate) {
            let expires: Date;

            if (typeof expiryDate === 'string') {
                expires = new Date(expiryDate);
            } else {
                expires = expiryDate;
            }

            if (!isNaN(expires.getTime())) {
                cookieString += `; expires=${expires.toUTCString()}`;
            }
        }

        // Set additional cookie flags for security
        cookieString += '; path=/; SameSite=Strict';

        document.cookie = cookieString;
    },

    /**
     * Get a cookie by name
     */
    getCookie(name: string): string | null {
        const nameEQ = encodeURIComponent(name) + '=';
        const cookies = document.cookie.split(';');

        for (const cookie of cookies) {
            const trimmed = cookie.trim();
            if (trimmed.startsWith(nameEQ)) {
                return decodeURIComponent(trimmed.substring(nameEQ.length));
            }
        }

        return null;
    },

    /**
     * Delete a cookie by name
     */
    deleteCookie(name: string): void {
        this.setCookie(name, '', new Date(0));
    },

    /**
     * Clear all auth-related cookies
     */
    clearAuthCookies(): void {
        this.deleteCookie('refreshToken');
        this.deleteCookie('refreshTokenExpiry');
    }
};
