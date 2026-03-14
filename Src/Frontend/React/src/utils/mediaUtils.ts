const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';

export const resolveMediaUrl = (url?: string | null): string => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${API_BASE_URL}${url}`;
};
