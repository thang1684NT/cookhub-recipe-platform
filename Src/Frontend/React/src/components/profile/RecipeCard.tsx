// src/components/profile/RecipeCard.tsx

import { useState } from 'react';
import { profileService, type Recipe } from '../../services/profile/ProfileService';
import { apiClient } from '../../services/apiClient';
import styles from '../../styles/profile/RecipeCard.module.scss';

interface RecipeCardProps {
    recipe: Recipe;
    onClick: () => void;
    showStatus?: boolean;
    onToggleFavorite?: (recipeId: string) => void;
    favoriteLoadingId?: string | null;
}

export default function RecipeCard({
    recipe,
    onClick,
    showStatus = false,
    onToggleFavorite,
    favoriteLoadingId
}: RecipeCardProps) {
    const [userRating] = useState<number>(recipe.averageRating || 0);

    const getThumbnailUrl = () => {
        if (!recipe.thumbnailUrl) {
            return '/RecipeImg.png';
        }

        if (recipe.thumbnailUrl.startsWith('http')) {
            return recipe.thumbnailUrl;
        }

        const baseUrl = apiClient['baseURL'] || '';
        return `${baseUrl}${recipe.thumbnailUrl}`;
    };

    const statusClass = profileService.getStatusClass(recipe.status || 'DRAFT');
    const statusText = profileService.getStatusText(recipe.status || 'DRAFT');

    const getDifficultyClass = (difficulty: string) => {
        switch (difficulty?.toUpperCase()) {
            case 'EASY': return 'difficultyEasy';
            case 'MEDIUM': return 'difficultyMedium';
            case 'HARD': return 'difficultyHard';
            default: return '';
        }
    };
    const difficultyClass = getDifficultyClass(recipe.difficulty || '');
    const difficultyText = profileService.getDifficultyText(recipe.difficulty || '');

    const isFavoriteLoading = favoriteLoadingId === recipe.id;

    const handleFavoriteClick = (event: React.MouseEvent<HTMLDivElement>) => {
        event.stopPropagation(); // Prevent card click
        if (onToggleFavorite && !isFavoriteLoading) {
            onToggleFavorite(recipe.id);
        }
    };

    // Render interactive stars (similar to Home)
    const renderInteractiveStars = () => {
        const rating = userRating;
        return (
            <div className={styles.interactiveRating}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        className={`${styles.starButton} ${star <= rating ? styles.starActive : ''}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            // Rating is read-only in profile view
                        }}
                        type="button"
                    >
                        <i className={`fa-star ${star <= rating ? 'fa-solid' : 'fa-regular'}`}></i>
                    </button>
                ))}
                <span className={styles.ratingValue}>{rating.toFixed(1)}</span>
            </div>
        );
    };

    return (
        <div className={styles.recipeCard} onClick={onClick}>
            <div className={styles.recipeImageWrapper}>
                <img
                    src={getThumbnailUrl()}
                    alt={recipe.title}
                    className={styles.recipeImage}
                    onError={(e) => {
                        e.currentTarget.src = '/RecipeImg.png';
                    }}
                />
                {showStatus && recipe.status && (
                    <div className={`${styles.statusBadge} ${styles[statusClass]}`}>
                        {statusText}
                    </div>
                )}
                {recipe.difficulty && (
                    <div className={`${styles.difficultyBadge} ${styles[difficultyClass]}`}>
                        {difficultyText}
                    </div>
                )}
            </div>

            <div className={styles.recipeBody}>
                <div className={styles.titleRow}>
                    <h3 className={styles.recipeTitle}>{recipe.title}</h3>
                    {recipe.authorName && (
                        <div className={styles.authorInfo}>
                            <i className="fa-solid fa-user"></i>
                            <span>{recipe.authorName}</span>
                        </div>
                    )}
                </div>

                <div className={styles.recipeMeta}>
                    {recipe.countryName && (
                        <div className={styles.metaItem}>
                            <i className="fa-solid fa-flag"></i> {recipe.countryName}
                        </div>
                    )}
                    {recipe.cookingTime !== undefined && recipe.cookingTime > 0 && (
                        <div className={styles.metaItem}>
                            <i className="fa-solid fa-clock"></i> {recipe.cookingTime}p
                        </div>
                    )}
                    {recipe.servingSize !== undefined && recipe.servingSize > 0 && (
                        <div className={styles.metaItem}>
                            <i className="fa-solid fa-users"></i> {recipe.servingSize}
                        </div>
                    )}
                </div>

                {recipe.tags && recipe.tags.length > 0 && (
                    <div className={styles.recipeTags}>
                        {recipe.tags.map((tag, index) => (
                            <span key={index} className={styles.tag}>{tag}</span>
                        ))}
                    </div>
                )}

                <div className={styles.recipeInteractions}>
                    <div className={styles.interactionGroup}>
                        <div
                            className={`${styles.interactionItem} ${styles.likeBtn} ${recipe.isFavorited ? styles.liked : ''} ${isFavoriteLoading ? styles.loading : ''}`}
                            onClick={handleFavoriteClick}
                            title={isFavoriteLoading ? 'Đang xử lý...' : recipe.isFavorited ? 'Bỏ yêu thích' : 'Yêu thích'}
                        >
                            {isFavoriteLoading ? (
                                <i className="fa-solid fa-spinner fa-spin"></i>
                            ) : (
                                <i className={`fa-heart ${recipe.isFavorited ? 'fa-solid' : 'fa-regular'}`}></i>
                            )}
                            <span>{recipe.favoriteCount || 0}</span>
                        </div>
                        <div className={`${styles.interactionItem} ${styles.commentBadge}`}>
                            <i className="fa-regular fa-comment"></i>
                            <span className={styles.commentCount}>{recipe.commentsCount || 0}</span>
                        </div>
                    </div>
                    {renderInteractiveStars()}
                </div>
            </div>
        </div>
    );
}