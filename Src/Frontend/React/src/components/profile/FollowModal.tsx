// src/components/profile/FollowModal.tsx

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileService, type FollowUser } from '../../services/profile/ProfileService';
import styles from '../../styles/profile/FollowModal.module.scss';

interface FollowModalProps {
    type: 'followers' | 'following';
    userId?: number;
    onClose: () => void;
}

export default function FollowModal({ type, userId, onClose }: FollowModalProps) {
    const navigate = useNavigate();
    const [users, setUsers] = useState<FollowUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadUsers();
    }, [type, userId]);

    const loadUsers = async () => {
        setIsLoading(true);
        try {
            const data = type === 'followers'
                ? await profileService.getFollowers(userId)
                : await profileService.getFollowing(userId);
            setUsers(data);
        } catch (error) {
            console.error('Load users error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleUserClick = (clickedUserId: number) => {
        navigate(`/profile?id=${clickedUserId}`);
        onClose();
    };

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    const getInitials = (name: string) => {
        return profileService.getInitials(name);
    };

    const getAvatarUrl = (avatarUrl?: string) => {
        if (!avatarUrl) return null;
        return profileService.buildAvatarUrl(avatarUrl);
    };

    const getLevelInfo = (level?: string) => {
        return profileService.formatLevel(level || 'NEW');
    };

    const title = type === 'followers' ? 'Người theo dõi' : 'Đang theo dõi';

    return (
        <div className={styles.modalOverlay} onClick={handleOverlayClick}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3 className={styles.modalTitle}>{title}</h3>
                    <button
                        className={styles.closeButton}
                        onClick={onClose}
                    >
                        <i className="fa-solid fa-times"></i>
                    </button>
                </div>

                <div className={styles.modalBody}>
                    {isLoading ? (
                        <div className={styles.loading}>
                            <i className="fa-solid fa-spinner fa-spin"></i>
                            Đang tải...
                        </div>
                    ) : users.length === 0 ? (
                        <div className={styles.emptyState}>
                            <i className={`fa-solid ${type === 'followers' ? 'fa-users' : 'fa-user-plus'}`}></i>
                            <p>
                                {type === 'followers'
                                    ? 'Chưa có người theo dõi'
                                    : 'Chưa theo dõi ai'}
                            </p>
                        </div>
                    ) : (
                        <div className={styles.userList}>
                            {users.map(user => {
                                const levelInfo = getLevelInfo(user.level);
                                const avatarUrl = getAvatarUrl(user.avatarUrl);

                                return (
                                    <div
                                        key={user.id}
                                        className={styles.userItem}
                                        onClick={() => handleUserClick(user.id)}
                                    >
                                        <div className={styles.userAvatar}>
                                            {avatarUrl ? (
                                                <img
                                                    src={avatarUrl}
                                                    alt={user.fullName}
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        e.currentTarget.parentElement!.textContent = getInitials(user.fullName);
                                                    }}
                                                />
                                            ) : (
                                                getInitials(user.fullName)
                                            )}
                                        </div>

                                        <div className={styles.userInfo}>
                                            <div className={styles.userName}>
                                                {user.fullName}
                                                <span className={`${styles.levelBadge} ${styles[levelInfo.class]}`}>
                                                    {levelInfo.text}
                                                </span>
                                            </div>
                                            <div className={styles.userUsername}>
                                                @{user.username}
                                            </div>
                                            {user.bio && (
                                                <div className={styles.userBio}>
                                                    {user.bio}
                                                </div>
                                            )}
                                        </div>

                                        <button className={styles.viewProfileBtn}>
                                            <i className="fa-solid fa-arrow-right"></i>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className={styles.modalFooter}>
                    <button
                        className={styles.closeFooterBtn}
                        onClick={onClose}
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
}