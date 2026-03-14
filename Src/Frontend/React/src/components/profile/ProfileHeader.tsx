import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileService, type User } from '../../services/profile/ProfileService';
import { followUser, unfollowUser } from '../../services/profileService';
import AvatarUploadModal from './AvatarUploadModal';
import FollowModal from './FollowModal';
import styles from '../../styles/profile/ProfileHeader.module.scss';

interface ProfileHeaderProps {
    user: User;
    onAvatarUpdate?: () => void;
    onEditClick?: () => void;
    isPublic?: boolean;
}

export default function ProfileHeader({ user, onAvatarUpdate, onEditClick, isPublic = false }: ProfileHeaderProps) {
    const navigate = useNavigate();
    const [showAvatarModal, setShowAvatarModal] = useState(false);
    const [showFollowModal, setShowFollowModal] = useState<'followers' | 'following' | null>(null);
    const [isFollowing, setIsFollowing] = useState(user.isFollowing || false);
    const [followersCount, setFollowersCount] = useState(user.followersCount || 0);

    const getInitials = () => {
        return profileService.getInitials(user.fullName || user.username);
    };

    const getAvatarUrl = () => {
        if (user.avatarUrl) {
            const baseUrl = profileService.buildAvatarUrl(user.avatarUrl);
            return `${baseUrl}?t=${new Date().getTime()}`;
        }
        return null;
    };

    const formatNumber = (num: number = 0) => {
        return profileService.formatNumber(num);
    };

    const levelInfo = profileService.formatLevel(user.level || 'NEW');

    // Handlers cho các stats
    const handleRecipesClick = () => {
        console.log('View recipes');
        // Tab recipes sẽ tự động hiển thị
    };

    const handleFollowersClick = () => {
        setShowFollowModal('followers');
    };

    const handleFollowingClick = () => {
        setShowFollowModal('following');
    };

    // Handler cho follow/unfollow
    const handleFollowToggle = async () => {
        try {
            if (isFollowing) {
                await unfollowUser(parseInt(user.id));
                setIsFollowing(false);
                setFollowersCount(prev => Math.max(0, prev - 1));
            } else {
                await followUser(parseInt(user.id));
                setIsFollowing(true);
                setFollowersCount(prev => prev + 1);
            }
        } catch (err) {
            console.error(err);
            alert((err as Error).message || 'Không thể cập nhật trạng thái theo dõi.');
        }
    };

    return (
        <>
            <div className={styles.profileHeader}>
                <div
                    className={styles.profileAvatar}
                    onClick={() => !isPublic && setShowAvatarModal(true)}
                    style={{ cursor: isPublic ? 'default' : 'pointer' }}
                >
                    {getAvatarUrl() ? (
                        <img
                            src={getAvatarUrl()!}
                            alt={user.fullName}
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.parentElement!.textContent = getInitials();
                            }}
                        />
                    ) : (
                        getInitials()
                    )}
                </div>

                <div className={styles.profileInfo}>
                    <h2 className={styles.profileName}>
                        {user.fullName || user.username || 'Người dùng'}
                    </h2>
                    <p className={styles.profileUsername}>
                        @{user.username || 'username'}
                    </p>
                    <p className={styles.profileBio}>
                        {user.bio || 'Chưa có giới thiệu'}
                    </p>

                    <div className={styles.profileStats}>
                        <div className={styles.statItem} onClick={handleRecipesClick}>
                            <div className={styles.statValue}>{user.recipesCount || 0}</div>
                            <div className={styles.statLabel}>Công thức</div>
                        </div>
                        <div className={styles.statItem} onClick={handleFollowersClick}>
                            <div className={styles.statValue}>
                                {formatNumber(followersCount)}
                            </div>
                            <div className={styles.statLabel}>Người theo dõi</div>
                        </div>
                        <div className={styles.statItem} onClick={handleFollowingClick}>
                            <div className={styles.statValue}>{user.followingCount || 0}</div>
                            <div className={styles.statLabel}>Đang theo dõi</div>
                        </div>

                    </div>

                    <div className={styles.profileActions}>
                        <span className={`${styles.trustBadge} ${styles[levelInfo.class]}`}>
                            <i className="fa-solid fa-shield-alt"></i>
                            <span className={styles.trustScore}>{user.trustScore || 0}</span> - {levelInfo.text}
                        </span>

                        {/* Follow/Unfollow button - only show on public profiles */}
                        {isPublic && (
                            <button
                                className={`${styles.btnFollow} ${isFollowing ? styles.following : styles.follow}`}
                                onClick={handleFollowToggle}
                            >
                                {isFollowing ? (
                                    <>
                                        <i className="fa-solid fa-user-check"></i>
                                        Đang theo dõi
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-user-plus"></i>
                                        Theo dõi
                                    </>
                                )}
                            </button>
                        )}

                        {isPublic && (
                            <button
                                className={styles.btnMessage}
                                onClick={() => navigate('/messages', {
                                    state: {
                                        prefillSearch: user.username || '',
                                        targetUser: {
                                            userId: parseInt(user.id),
                                            username: user.username,
                                            avatarUrl: user.avatarUrl
                                        }
                                    }
                                })}
                            >
                                <i className="fa-solid fa-paper-plane"></i>
                                Nhắn tin
                            </button>
                        )}

                        {/* Edit button - only show on own profile */}
                        {!isPublic && onEditClick && (
                            <button className={styles.btnEdit} onClick={onEditClick}>
                                <i className="fa-solid fa-edit"></i>
                                Chỉnh sửa thông tin
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Avatar Modal */}
            {showAvatarModal && (
                <AvatarUploadModal
                    currentAvatarUrl={getAvatarUrl()}
                    onClose={() => setShowAvatarModal(false)}
                    onUploadSuccess={() => {
                        setShowAvatarModal(false);
                        if (onAvatarUpdate) onAvatarUpdate();
                    }}
                />
            )}

            {/* Follow Modal */}
            {showFollowModal && (
                <FollowModal
                    type={showFollowModal}
                    userId={parseInt(user.id)}
                    onClose={() => setShowFollowModal(null)}
                />
            )}
        </>
    );
}