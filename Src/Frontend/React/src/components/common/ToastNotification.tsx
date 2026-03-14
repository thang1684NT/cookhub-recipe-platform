// src/components/common/ToastNotification.tsx

import { useEffect } from 'react';
import styles from '../../styles/common/ToastNotification.module.scss';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastNotificationProps {
    message: string;
    type?: ToastType;
    duration?: number;
    onClose: () => void;
}

export default function ToastNotification({
    message,
    type = 'success',
    duration = 3000,
    onClose
}: ToastNotificationProps) {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);

        return () => clearTimeout(timer);
    }, [duration, onClose]);

    const getIcon = () => {
        switch (type) {
            case 'success':
                return 'fa-circle-check';
            case 'error':
                return 'fa-circle-xmark';
            case 'warning':
                return 'fa-triangle-exclamation';
            case 'info':
                return 'fa-circle-info';
            default:
                return 'fa-circle-check';
        }
    };

    return (
        <div className={`${styles.toast} ${styles[type]}`}>
            <div className={styles.toastIcon}>
                <i className={`fa-solid ${getIcon()}`}></i>
            </div>
            <div className={styles.toastMessage}>
                {message}
            </div>
            <button className={styles.toastClose} onClick={onClose}>
                <i className="fa-solid fa-times"></i>
            </button>
        </div>
    );
}