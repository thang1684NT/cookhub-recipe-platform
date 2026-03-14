export const formatDateTime = (value: string): string => {
    try {
        return new Date(value).toLocaleString('vi-VN', {
            dateStyle: 'short',
            timeStyle: 'short'
        });
    } catch {
        return value;
    }
};

export const getDifficultyText = (difficulty?: string | null): string => {
    if (!difficulty) return '—';
    const map: Record<string, string> = {
        EASY: 'Dễ',
        MEDIUM: 'Trung bình',
        HARD: 'Khó'
    };
    return map[difficulty] || difficulty;
};

export const getStatusText = (status?: string | null): string => {
    if (!status) return '—';
    const map: Record<string, string> = {
        APPROVED: 'Đã duyệt',
        PENDING: 'Chờ duyệt',
        REJECTED: 'Bị từ chối',
        DRAFT: 'Bản nháp'
    };
    return map[status] || status;
};
