import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import { reportContent } from '../services/ReportService';
import styles from '../styles/Report.module.scss';

interface ReportButtonProps {
    entityType: 'Recipe' | 'Comment' | 'User';
    entityId: number;
    showIconOnly?: boolean;
}

const ReportButton = ({ entityType, entityId, showIconOnly = false }: ReportButtonProps) => {
    const { isAuthenticated, refreshUser } = useAuth();
    const [modalOpen, setModalOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleOpenModal = () => {
        if (!isAuthenticated) {
            alert('Vui lòng đăng nhập để báo cáo.');
            return;
        }
        setModalOpen(true);
        setError('');
        setSuccess('');
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setReason('');
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) {
            setError('Vui lòng nhập lý do báo cáo.');
            return;
        }
        if (reason.trim().length < 10) {
            setError('Lý do báo cáo phải có ít nhất 10 ký tự.');
            return;
        }

        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            await reportContent({ entityType, entityId, reason });
            setSuccess('Báo cáo của bạn đã được gửi thành công. Cảm ơn bạn đã đóng góp!');
            setTimeout(() => {
                handleCloseModal();
            }, 3000);
        } catch (err) {
            const errorMessage = (err as Error).message || 'Không thể gửi báo cáo. Vui lòng thử lại.';
            if (errorMessage === 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.') {
                if (typeof (window as any).showLoginModal === 'function') {
                    (window as any).showLoginModal();
                } else if (refreshUser) {
                    refreshUser();
                } else {
                    alert(errorMessage);
                }
            } else {
                setError(errorMessage);
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (!isAuthenticated) {
        return null;
    }

    const getEntityName = () => {
        switch (entityType) {
            case 'Recipe':
                return 'công thức';
            case 'Comment':
                return 'bình luận';
            case 'User':
                return 'người dùng';
            default:
                return 'nội dung';
        }
    };

    const modalContent = modalOpen ? (
        <div className={styles.modalOverlay} onClick={handleCloseModal}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <h2>Báo cáo nội dung</h2>
                    <button 
                        type="button" 
                        className={styles.closeButton} 
                        onClick={handleCloseModal}
                        aria-label="Đóng"
                    >
                        <i className="fa-solid fa-times"></i>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className={styles.modalForm}>
                    <div className={styles.modalBody}>
                        {error && (
                            <div className={`${styles.statusMessage} ${styles.error}`}>
                                {error}
                            </div>
                        )}
                        {success && (
                            <div className={`${styles.statusMessage} ${styles.success}`}>
                                {success}
                            </div>
                        )}
                        
                        <p className={styles.description}>
                            Bạn đang báo cáo {getEntityName()} này. Vui lòng cho chúng tôi biết lý do:
                        </p>
                        
                        <textarea
                            className={styles.textarea}
                            placeholder="Ví dụ: Nội dung không phù hợp, spam, vi phạm bản quyền..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            maxLength={500}
                            required
                            disabled={submitting || !!success}
                            rows={5}
                        />
                        <div className={styles.charCounter}>
                            {reason.length}/500
                        </div>
                    </div>

                    <div className={styles.modalFooter}>
                        <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={handleCloseModal}
                            disabled={submitting}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className={styles.primaryButton}
                            disabled={submitting || !reason.trim() || !!success}
                        >
                            {submitting ? 'Đang gửi...' : 'Gửi báo cáo'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    ) : null;

    return (
        <>
            <button
                type="button"
                className={styles.reportButton}
                onClick={handleOpenModal}
                title="Báo cáo nội dung không phù hợp"
            >
                <i className="fa-regular fa-flag"></i>
                {!showIconOnly && ' Báo cáo'}
            </button>

            {typeof document !== 'undefined' && createPortal(modalContent, document.body)}
        </>
    );
};

export default ReportButton;

