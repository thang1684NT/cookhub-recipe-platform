// src/components/profile/FavoritesTab.tsx

import { useNavigate } from 'react-router-dom';
import type { Recipe } from '../../services/profile/ProfileService';
import RecipeCard from './RecipeCard';
import styles from '../../styles/profile/FavoritesTab.module.scss';

interface FavoritesTabProps {
    favorites: Recipe[];
    isLoading: boolean;
    onRefresh: () => void;
}

export default function FavoritesTab({ favorites, isLoading, onRefresh }: FavoritesTabProps) {
    const navigate = useNavigate();

    const handleRecipeClick = (recipeId: string) => {
        navigate(`/recipes/${recipeId}`);
    };

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <i className="fa-solid fa-spinner fa-spin"></i> Đang tải...
            </div>
        );
    }

    if (favorites.length === 0) {
        return (
            <div className={styles.emptyState}>
                <i className="fa-solid fa-heart"></i>
                <h3>Chưa có công thức yêu thích</h3>
                <p>Khám phá và lưu lại những công thức bạn thích!</p>
                <button
                    className={styles.btnExplore}
                    onClick={() => navigate('/home')}
                >
                    <i className="fa-solid fa-compass"></i>
                    Khám phá công thức
                </button>
            </div>
        );
    }

    return (
        <div className={styles.favoritesTab}>
            <div className={styles.filterBar}>
                <div className={styles.resultsCount}>
                    Tổng cộng: <strong>{favorites.length}</strong> công thức yêu thích
                </div>
                <button
                    className={styles.btnRefresh}
                    onClick={onRefresh}
                >
                    <i className="fa-solid fa-sync-alt"></i>
                    Làm mới
                </button>
            </div>

            <div className={styles.recipeGrid}>
                {favorites.map(recipe => (
                    <RecipeCard
                        key={recipe.id}
                        recipe={recipe}
                        onClick={() => handleRecipeClick(recipe.id)}
                        showStatus={false}
                    />
                ))}
            </div>
        </div>
    );
}