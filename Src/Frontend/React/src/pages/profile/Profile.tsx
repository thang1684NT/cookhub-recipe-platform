import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ChefHat } from 'lucide-react';
import { profileService, type User, type Recipe } from '../../services/profile/ProfileService';
import ProfileHeader from '../../components/profile/ProfileHeader';
import ProfileTabs from '../../components/profile/ProfileTabs';
import RecipesTab from '../../components/profile/RecipesTab';
import FavoritesTab from '../../components/profile/FavoritesTab';
import CheckpointTab from '../../components/profile/CheckpointTab';
import ActivityTab from '../../components/profile/ActivityTab';
import ReportCenter from '../../components/profile/ReportCenter';
import EditProfileForm from '../../components/profile/EditProfileForm';
import ChangePasswordForm from '../../components/profile/ChangePasswordForm';
import styles from '../../styles/profile/Profile.module.scss';

type TabType = 'recipes' | 'favorites' | 'checkpoint'; // CHỈ CÓ 3 TAB
type PageType = 'myprofile' | 'editmyprofile' | 'changepassword' | 'recentactivity' | 'reportcenter';

export default function Profile() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const [currentPage, setCurrentPage] = useState<PageType>('myprofile');
    const [currentTab, setCurrentTab] = useState<TabType>('recipes');
    const [user, setUser] = useState<User | null>(null);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [favorites, setFavorites] = useState<Recipe[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
    const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);

    // Initialize from URL params
    useEffect(() => {
        const page = (searchParams.get('page') as PageType) || 'myprofile';
        const tab = (searchParams.get('tab') as TabType) || 'recipes';

        setCurrentPage(page);
        if (page === 'myprofile') {
            setCurrentTab(tab);
        }
    }, [searchParams]);

    // Load user profile
    useEffect(() => {
        loadUserProfile();
    }, []);

    // Load tab content when switching tabs
    useEffect(() => {
        if (currentPage === 'myprofile') {
            loadTabContent(currentTab);
        }
    }, [currentPage, currentTab]);

    const loadUserProfile = async () => {
        setIsLoading(true);
        try {
            const userData = await profileService.getProfile();
            if (userData) {
                setUser(userData);
            }
        } catch (error) {
            console.error('Failed to load profile:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const loadTabContent = async (tab: TabType) => {
        switch (tab) {
            case 'recipes':
                await loadRecipes();
                break;
            case 'favorites':
                await loadFavorites();
                break;
            case 'checkpoint':
                // Tab này tự load data
                break;
        }
    };

    const loadRecipes = async (filters?: { status?: string; page?: number }) => {
        setIsLoadingRecipes(true);
        try {
            const recipesData = await profileService.getUserRecipes(filters);
            setRecipes(recipesData);
        } catch (error) {
            console.error('Failed to load recipes:', error);
        } finally {
            setIsLoadingRecipes(false);
        }
    };

    const loadFavorites = async () => {
        setIsLoadingFavorites(true);
        try {
            const favoritesData = await profileService.getFavoriteRecipes();
            setFavorites(favoritesData);
        } catch (error) {
            console.error('Failed to load favorites:', error);
        } finally {
            setIsLoadingFavorites(false);
        }
    };

    const handleTabChange = (tab: TabType) => {
        setCurrentTab(tab);
        updateURL('myprofile', tab);
    };

    const handlePageChange = (page: PageType) => {
        setCurrentPage(page);
        updateURL(page, page === 'myprofile' ? currentTab : undefined);
    };

    const updateURL = (page: PageType, tab?: TabType) => {
        const params = new URLSearchParams();
        params.set('page', page);
        if (tab && page === 'myprofile') {
            params.set('tab', tab);
        }
        setSearchParams(params);
    };

    const handleProfileUpdate = async () => {
        await loadUserProfile();
        handlePageChange('myprofile');
    };

    const handleAvatarUpdate = async () => {
        await loadUserProfile();
    };

    const handlePasswordChange = () => {
        navigate('/login');
    };

    if (isLoading) {
        return (
            <div className={styles.profileContainer}>
                <div className={styles.loading}>Đang tải...</div>
            </div>
        );
    }

    return (
        <div className={styles.profileContainer}>
            {/* Sidebar Navigation */}
            <div className={styles.profileSidebar}>
                <div className={styles.profileSidebarHeader}>
                    <button
                        type="button"
                        className={styles.profileLogo}
                        onClick={() => navigate('/home')}
                    >
                        <div className={styles.profileLogoIcon}>
                            <ChefHat size={28} />
                        </div>
                        <span>CookHub</span>
                    </button>
                </div>

                <nav className={styles.profileNavMenu}>
                    <div className={styles.profileNavSection}>
                        <div className={styles.profileNavSectionTitle}>Quản lý hồ sơ</div>

                        <a
                            href="#"
                            className={`${styles.profileNavItem} ${currentPage === 'myprofile' ? styles.active : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                handlePageChange('myprofile');
                            }}
                        >
                            <i className={`${styles.profileNavIcon} fa-solid fa-user`}></i>
                            <span>Cá nhân</span>
                        </a>

                        <a
                            href="#"
                            className={`${styles.profileNavItem} ${currentPage === 'editmyprofile' ? styles.active : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                handlePageChange('editmyprofile');
                            }}
                        >
                            <i className={`${styles.profileNavIcon} fa-solid fa-edit`}></i>
                            <span>Chỉnh sửa thông tin</span>
                        </a>

                        <a
                            href="#"
                            className={`${styles.profileNavItem} ${currentPage === 'changepassword' ? styles.active : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                handlePageChange('changepassword');
                            }}
                        >
                            <i className={`${styles.profileNavIcon} fa-solid fa-lock`}></i>
                            <span>Bảo mật</span>
                        </a>

                        {/* HOẠT ĐỘNG GẦN ĐÂY */}
                        <a
                            href="#"
                            className={`${styles.profileNavItem} ${currentPage === 'recentactivity' ? styles.active : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                handlePageChange('recentactivity');
                            }}
                        >
                            <i className={`${styles.profileNavIcon} fa-solid fa-history`}></i>
                            <span>Hoạt động gần đây</span>
                        </a>

                        {/* TRUNG TÂM BÁO CÁO */}
                        <a
                            href="#"
                            className={`${styles.profileNavItem} ${currentPage === 'reportcenter' ? styles.active : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                handlePageChange('reportcenter');
                            }}
                        >
                            <i className={`${styles.profileNavIcon} fa-solid fa-flag`}></i>
                            <span>Trung tâm báo cáo</span>
                        </a>
                    </div>
                </nav>

                <div className={styles.profileSidebarFooter}>
                    <a
                        href="#"
                        className={styles.backToMain}
                        onClick={(e) => {
                            e.preventDefault();
                            navigate('/home');
                        }}
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                        <span>Về trang chủ</span>
                    </a>
                </div>
            </div>

            {/* Main Content */}
            <div className={styles.profileMainContent}>
                {/* TRANG CÁ NHÂN - CÓ TABS */}
                {currentPage === 'myprofile' && user && (
                    <div className={styles.profileContentWrapper}>
                        <ProfileHeader
                            user={user}
                            onAvatarUpdate={handleAvatarUpdate}
                            onEditClick={() => handlePageChange('editmyprofile')}
                        />

                        <ProfileTabs
                            currentTab={currentTab}
                            onTabChange={handleTabChange}
                        />

                        {currentTab === 'recipes' && (
                            <RecipesTab
                                recipes={recipes}
                                isLoading={isLoadingRecipes}
                                onRefresh={loadRecipes}
                                gridColumns={2}
                            />
                        )}

                        {currentTab === 'favorites' && (
                            <FavoritesTab
                                favorites={favorites}
                                isLoading={isLoadingFavorites}
                                onRefresh={loadFavorites}
                            />
                        )}

                        {currentTab === 'checkpoint' && user && (
                            <CheckpointTab userId={parseInt(user.id)} />
                        )}
                    </div>
                )}

                {/* TRANG CHỈNH SỬA THÔNG TIN */}
                {currentPage === 'editmyprofile' && user && (
                    <EditProfileForm
                        user={user}
                        onSuccess={handleProfileUpdate}
                        onCancel={() => handlePageChange('myprofile')}
                    />
                )}

                {/* TRANG ĐỔI MẬT KHẨU */}
                {currentPage === 'changepassword' && (
                    <ChangePasswordForm
                        onSuccess={handlePasswordChange}
                        onCancel={() => handlePageChange('myprofile')}
                    />
                )}

                {/* TRANG HOẠT ĐỘNG GẦN ĐÂY - TRANG RIÊNG */}
                {currentPage === 'recentactivity' && (
                    <div className={styles.profileContentWrapper}>
                        <ActivityTab />
                    </div>
                )}

                {/* TRUNG TÂM BÁO CÁO */}
                {currentPage === 'reportcenter' && (
                    <div className={styles.profileContentWrapper}>
                        <ReportCenter />
                    </div>
                )}
            </div>
        </div>
    );
}