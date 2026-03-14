import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCommunityUsers, fetchFollowingUsers } from '../services/communityService';
import type { CommunityUser, UserLevel } from '../types/community.types';
import { followUser, unfollowUser } from '../services/profileService';
import { profileService } from '../services/profile/ProfileService';
import styles from '../styles/Community.module.scss';

const ITEMS_PER_PAGE = 9;


const sortOptions = [
    { label: 'Mặc định', value: 'default' },
    { label: 'Điểm tin cậy', value: 'trust' },
    { label: 'Công thức', value: 'recipes' },
    { label: 'Người theo dõi', value: 'followers' }
];

const levelLabels: Record<UserLevel, string> = {
    NEW: 'Mới',
    VERIFIED: 'Đã xác minh',
    TRUSTED: 'Tin cậy',
    BRONZE: 'Đồng',
    SILVER: 'Bạc',
    GOLD: 'Vàng',
    PLATINUM: 'Bạch kim'
};

const Community = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState<CommunityUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [levelFilter] = useState<UserLevel | ''>('');
    const [sortBy, setSortBy] = useState('default');
    const [page, setPage] = useState(1);
    const [followingIds, setFollowingIds] = useState<Set<number>>(new Set());
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);

    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const profile = await profileService.getProfile();
                if (profile) setCurrentUserId(Number(profile.id));
            } catch (e) {
                console.error("Failed to load current user", e);
            }
        };
        fetchCurrentUser();
    }, []);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setError('');
                const [communityUsers, following] = await Promise.all([
                    fetchCommunityUsers(),
                    fetchFollowingUsers()
                ]);
                const followingSet = new Set(following);
                setFollowingIds(followingSet);
                const visibleUsers = communityUsers.filter(user => {
                    const normalizedRole = user.roleName?.toUpperCase()
                        || (user.roleId === 3 ? 'ADMIN' : user.roleId === 2 ? 'MODERATOR' : undefined);
                    return normalizedRole !== 'ADMIN' && normalizedRole !== 'MODERATOR';
                });
                setUsers(
                    visibleUsers.map(user => ({
                        ...user,
                        fullName: user.fullName || user.username,
                        isFollowing: followingSet.has(user.id)
                    }))
                );
            } catch (err) {
                console.error(err);
                setError((err as Error).message || 'Không thể tải danh sách cộng đồng.');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const filteredUsers = useMemo(() => {
        let list = [...users];
        if (search.trim()) {
            const keyword = search.trim().toLowerCase();
            list = list.filter(user =>
                user.username.toLowerCase().includes(keyword) ||
                user.fullName.toLowerCase().includes(keyword)
            );
        }
        if (levelFilter) {
            list = list.filter(user => user.level === levelFilter);
        }
        list.sort((a, b) => {
            switch (sortBy) {
                case 'trust':
                    return b.trustScore - a.trustScore;
                case 'recipes':
                    return b.recipesCount - a.recipesCount;
                case 'followers':
                    return b.followersCount - a.followersCount;
                default:
                    return 0;
            }
        });
        return list;
    }, [users, search, levelFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
    const paginatedUsers = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const handleFollowToggle = async (userId: number, isFollowing: boolean) => {
        try {
            if (isFollowing) {
                await unfollowUser(userId);
                setFollowingIds(prev => {
                    const next = new Set(prev);
                    next.delete(userId);
                    return next;
                });
                setUsers(prev => prev.map(user =>
                    user.id === userId
                        ? { ...user, isFollowing: false, followersCount: Math.max(0, user.followersCount - 1) }
                        : user
                ));
            } else {
                await followUser(userId);
                setFollowingIds(prev => new Set(prev).add(userId));
                setUsers(prev => prev.map(user =>
                    user.id === userId
                        ? { ...user, isFollowing: true, followersCount: user.followersCount + 1 }
                        : user
                ));
            }
        } catch (err) {
            console.error(err);
            alert((err as Error).message || 'Không thể cập nhật trạng thái theo dõi.');
        }
    };

    const getAvatarUrl = (avatarUrl?: string) => {
        if (avatarUrl) {
            return profileService.buildAvatarUrl(avatarUrl);
        }
        return null;
    };

    const handleNavigateProfile = (id: number) => {
        if (currentUserId === id) {
            navigate('/my-profile');
        } else {
            navigate(`/profile?id=${id}`);
        }
    };

    const totalUsers = filteredUsers.length;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <div className={styles.titleGroup}>
                        <div className={styles.eyebrow}>👥 Cộng đồng</div>
                        <h1>Khám phá cộng đồng nấu ăn</h1>
                        <p>Kết nối với những đầu bếp tài năng và chia sẻ đam mê nấu ăn cùng nhau.</p>
                    </div>
                    <div className={styles.stats}>
                        <div className={styles.statCard}>
                            <div className={styles.statValue}>{totalUsers}</div>
                            <div className={styles.statLabel}>Thành viên</div>
                        </div>
                    </div>
                </div>
                <div className={styles.controls}>
                    <div className={styles.controlGroup}>
                        <div className={styles.controlLabel}>Tìm kiếm:</div>
                        <div className={styles.searchWrapper}>
                            <i className="fa-solid fa-magnifying-glass"></i>
                            <input
                                className={styles.searchInput}
                                placeholder="Tìm thành viên theo tên..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                    </div>
                    <div className={styles.controlGroup}>
                        <div className={styles.controlLabel}>Sắp xếp:</div>
                        <select
                            className={styles.selectInput}
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value);
                                setPage(1);
                            }}
                        >
                            {sortOptions.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </header>

            {loading ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-spinner-third fa-spin"></i>
                    <h3>Đang tải cộng đồng...</h3>
                </div>
            ) : error ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-circle-exclamation"></i>
                    <h3>Ôi! Có lỗi xảy ra</h3>
                    <p>{error}</p>
                </div>
            ) : paginatedUsers.length === 0 ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-users-slash"></i>
                    <h3>Không tìm thấy thành viên nào</h3>
                    <p>Hãy thử điều chỉnh bộ lọc để tìm thêm thành viên khác.</p>
                </div>
            ) : null}

            {!loading && !error && paginatedUsers.length > 0 && (
                <>
                    <div className={styles.cardGrid}>
                        {paginatedUsers.map(user => (
                            <article key={user.id} className={styles.card} onClick={() => handleNavigateProfile(user.id)}>
                                <div className={styles.cardHeader}>
                                    <div className={styles.avatarWrapper}>
                                        {getAvatarUrl(user.avatarUrl) ? (
                                            <img src={getAvatarUrl(user.avatarUrl)!} alt={user.fullName} className={styles.avatar} />
                                        ) : (
                                            <div className={styles.avatarFallback}>
                                                {profileService.getInitials(user.fullName || user.username)}
                                            </div>
                                        )}
                                        <span className={`${styles.levelBadge} ${styles[`level${user.level}`]}`}>
                                            <i className="fa-solid fa-medal"></i>
                                        </span>
                                    </div>
                                    <div className={styles.cardInfo}>
                                        <h3 className={styles.cardName}>{user.fullName || user.username}</h3>
                                        <span className={styles.cardUsername}>@{user.username}</span>
                                        <span className={`${styles.levelText} ${styles[`level${user.level}`]}`}>{levelLabels[user.level]}</span>
                                    </div>
                                </div>
                                <p className={styles.cardBio}>{user.bio || 'Chưa có giới thiệu.'}</p>
                                <div className={styles.cardStats}>
                                    <div className={styles.statItem}>
                                        <i className="fa-solid fa-star"></i>
                                        <span>{user.trustScore} điểm</span>
                                    </div>
                                    <div className={styles.statItem}>
                                        <i className="fa-solid fa-book"></i>
                                        <span>{user.recipesCount} công thức</span>
                                    </div>
                                    <div className={styles.statItem}>
                                        <i className="fa-solid fa-users"></i>
                                        <span>{user.followersCount} theo dõi</span>
                                    </div>
                                </div>
                                <div className={styles.cardActions}>
                                    <button
                                        type="button"
                                        className={`${styles.followButton} ${user.isFollowing || followingIds.has(user.id) ? styles.following : styles.follow}`}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            handleFollowToggle(user.id, user.isFollowing || followingIds.has(user.id));
                                        }}
                                    >
                                        {user.isFollowing || followingIds.has(user.id)
                                            ? <><i className="fa-solid fa-user-check"></i> Đang theo dõi</>
                                            : <><i className="fa-solid fa-user-plus"></i> Theo dõi</>}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className={styles.pagination}>
                            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNumber) => (
                                <button
                                    key={pageNumber}
                                    className={`${styles.pageButton} ${pageNumber === page ? styles.active : ''}`}
                                    onClick={() => {
                                        setPage(pageNumber);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                >
                                    {pageNumber}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Community;
