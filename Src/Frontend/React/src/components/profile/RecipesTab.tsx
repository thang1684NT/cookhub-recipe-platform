import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Recipe } from '../../services/profile/ProfileService';
import { addFavorite, removeFavorite } from '../../services/favoriteService';
import RecipeCard from './RecipeCard';
import styles from '../../styles/profile/RecipesTab.module.scss';

interface RecipesTabProps {
    recipes: Recipe[];
    isLoading: boolean;
    onRefresh: (filters?: { status?: string; page?: number }) => void;
    isPublic?: boolean;
    gridColumns?: number;
}

const statusFilters = [
    { label: 'Tất cả', value: '' },
    { label: 'Đã duyệt', value: 'APPROVED' },
    { label: 'Chờ duyệt', value: 'PENDING' },
    { label: 'Từ chối', value: 'REJECTED' },
    { label: 'Bản nháp', value: 'DRAFT' },
    { label: 'Đã ẩn', value: 'HIDDEN' }
];

export default function RecipesTab({
    recipes,
    isLoading,
    onRefresh,
    isPublic = false,
    gridColumns
}: RecipesTabProps) {
    const navigate = useNavigate();
    const [status, setStatus] = useState('');
    const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(null);
    const [localRecipes, setLocalRecipes] = useState<Recipe[]>(recipes);

    // Sync với props recipes khi có thay đổi
    useEffect(() => {
        setLocalRecipes(recipes);
    }, [recipes]);

    const handleRecipeClick = (recipeId: string) => {
        navigate(`/recipes/${recipeId}`);
    };

    const handleStatusChange = (newStatus: string) => {
        setStatus(newStatus);
        onRefresh({ status: newStatus, page: 1 });
    };

    // Xử lý toggle favorite
    const handleToggleFavorite = async (recipeId: string) => {
        if (favoriteLoadingId) return; // Prevent multiple clicks

        try {
            setFavoriteLoadingId(recipeId);

            const recipe = localRecipes.find(r => r.id === recipeId);
            if (!recipe) return;

            // Toggle favorite trên server
            if (recipe.isFavorited) {
                await removeFavorite(Number(recipeId));
            } else {
                await addFavorite(Number(recipeId));
            }

            // Cập nhật local state
            setLocalRecipes(prev => prev.map(r =>
                r.id === recipeId
                    ? {
                        ...r,
                        isFavorited: !r.isFavorited,
                        favoriteCount: r.isFavorited
                            ? Math.max(0, (r.favoriteCount || 0) - 1)
                            : (r.favoriteCount || 0) + 1
                    }
                    : r
            ));
        } catch (error) {
            console.error('Error toggling favorite:', error);
            // Có thể thêm toast notification ở đây
        } finally {
            setFavoriteLoadingId(null);
        }
    };

    const gridStyle = gridColumns
        ? { gridTemplateColumns: `repeat(${gridColumns}, 1fr)` }
        : {};

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <i className="fa-solid fa-spinner fa-spin"></i> Đang tải...
            </div>
        );
    }

    if (localRecipes.length === 0 && !status) {
        return (
            <div className={styles.emptyState}>
                <i className="fa-solid fa-book"></i>
                <h3>Chưa có công thức nào</h3>
                {!isPublic && (
                    <>
                        <p>Bắt đầu chia sẻ công thức nấu ăn của bạn ngay!</p>
                        <button
                            className={styles.btnCreate}
                            onClick={() => navigate('/recipes/create')}
                        >
                            <i className="fa-solid fa-plus"></i>
                            Tạo công thức mới
                        </button>
                    </>
                )}
            </div>
        );
    }

    return (
        <div className={styles.recipesTab}>
            <div className={styles.filterBar}>
                {!isPublic ? (
                    <div className={styles.filterGroup}>
                        {statusFilters.map(filter => (
                            <button
                                key={filter.value}
                                className={`${styles.filterBtn} ${status === filter.value ? styles.active : ''}`}
                                onClick={() => handleStatusChange(filter.value)}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className={styles.filterGroup}>
                        <span style={{ fontWeight: 600, color: '#475569' }}>
                            Danh sách công thức ({localRecipes.length})
                        </span>
                    </div>
                )}
                <button
                    className={styles.btnRefresh}
                    onClick={() => onRefresh({ status, page: 1 })}
                >
                    <i className="fa-solid fa-sync-alt"></i>
                    Làm mới
                </button>
            </div>

            {localRecipes.length === 0 ? (
                <div className={styles.emptyState}>
                    <p>Không tìm thấy công thức nào với bộ lọc này.</p>
                </div>
            ) : (
                <div className={styles.recipeGrid} style={gridStyle}>
                    {localRecipes.map(recipe => (
                        <RecipeCard
                            key={recipe.id}
                            recipe={recipe}
                            onClick={() => handleRecipeClick(recipe.id)}
                            showStatus={!isPublic}
                            onToggleFavorite={handleToggleFavorite}
                            favoriteLoadingId={favoriteLoadingId}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}