import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { profileService, type User, type Recipe } from '../services/profile/ProfileService';
import { addFavorite, removeFavorite } from '../services/favoriteService';
import ProfileHeader from '../components/profile/ProfileHeader';
import RecipesTab from '../components/profile/RecipesTab';
import ReportButton from '../components/Report';
import styles from '../styles/profile/Profile.module.scss';

export default function PublicProfile() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const userId = searchParams.get('id');

    const [user, setUser] = useState<User | null>(null);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
    const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(null);

    // Load user profile
    useEffect(() => {
        if (userId) {
            loadUserProfile(Number(userId));
            loadRecipes(Number(userId));
        }
    }, [userId]);

    const loadUserProfile = async (id: number) => {
        setIsLoading(true);
        try {
            const userData = await profileService.getPublicProfile(id);
            if (userData) {
                setUser(userData);
            } else {
                console.error('User not found');
            }
        } catch (error) {
            console.error('Failed to load profile:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const loadRecipes = async (id: number, filters?: { page?: number }) => {
        setIsLoadingRecipes(true);
        try {
            const recipesData = await profileService.getPublicUserRecipes(id, {
                status: 'APPROVED',
                page: filters?.page
            });
            setRecipes(recipesData);
        } catch (error) {
            console.error('Failed to load recipes:', error);
        } finally {
            setIsLoadingRecipes(false);
        }
    };

    const updateRecipeFavoriteState = (recipeId: string, isFavorited: boolean) => {
        setRecipes(prev =>
            prev.map(recipe =>
                recipe.id === recipeId
                    ? {
                        ...recipe,
                        isFavorited,
                        favoriteCount: Math.max(0, (recipe.favoriteCount || 0) + (isFavorited ? 1 : -1))
                    }
                    : recipe
            )
        );
    };

    const handleToggleFavorite = async (recipeId: string) => {
        console.log('handleToggleFavorite called with id:', recipeId);
        const target = recipes.find(recipe => recipe.id === recipeId);
        if (!target) {
            console.error('Recipe not found in list:', recipeId);
            return;
        }

        const nextState = !target.isFavorited;
        console.log('Toggling favorite to:', nextState);
        updateRecipeFavoriteState(recipeId, nextState);
        setFavoriteLoadingId(recipeId);

        try {
            const recipeNumericId = Number(recipeId);
            if (Number.isNaN(recipeNumericId)) {
                throw new Error('Invalid recipe id');
            }

            if (nextState) {
                await addFavorite(recipeNumericId);
            } else {
                await removeFavorite(recipeNumericId);
            }
        } catch (error) {
            console.error('Failed to toggle favorite on public profile:', error);
            updateRecipeFavoriteState(recipeId, !nextState);
            alert('Không thể cập nhật yêu thích. Vui lòng thử lại.');
        } finally {
            setFavoriteLoadingId(null);
        }
    };

    if (isLoading) {
        return (
            <div className={styles.loading}>Đang tải...</div>
        );
    }

    if (!user) {
        return (
            <div className={styles.error}>
                <p>Không tìm thấy người dùng</p>
                <button onClick={() => navigate('/community')} style={{ marginTop: '10px', padding: '8px 16px', borderRadius: '8px', border: '1px solid #ccc', cursor: 'pointer' }}>
                    Quay lại cộng đồng
                </button>
            </div>
        );
    }

    return (
        <div className={styles.profileContainer} style={{ minHeight: 'auto', background: 'transparent' }}>
            <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
                <ProfileHeader
                    user={user}
                    isPublic={true}
                />
                {/* Add the Report Button next to the Follow button in the profile header */}
                <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-start', gap: '12px', alignItems: 'center' }}>
                    <ReportButton entityType="User" entityId={Number(userId)} />
                </div>
                <div style={{ marginTop: '20px' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '16px', color: '#334155' }}>
                        Công thức của {user.fullName || user.username}
                    </h3>
                    <RecipesTab
                        recipes={recipes}
                        isLoading={isLoadingRecipes}
                        onRefresh={(filters) => userId && loadRecipes(Number(userId), filters)}
                        isPublic={true}
                        gridColumns={2}
                    // onToggleFavorite={handleToggleFavorite}
                    // favoriteLoadingId={favoriteLoadingId}
                    />
                </div>
            </div>
        </div>
    );
}
