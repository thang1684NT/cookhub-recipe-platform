import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import styles from '../styles/Home.module.scss';
import pageStyles from '../styles/SmartSuggestionPage.module.scss';
import { smartSearchService } from '../services/smartSearchService';
import { addFavorite, removeFavorite } from '../services/favoriteService';
import { rateRecipe } from '../services/ratingService';

interface Recipe {
    id: number;
    title: string;
    authorName: string;
    authorId: number;
    country: string;
    difficulty: 'EASY' | 'MEDIUM' | 'HARD';
    category: string;
    tags: string[];
    cookingTime: number;
    servingSize: number;
    rating: number;
    favoriteCount: number;
    comments: number;
    thumbnail: string;
    isFavorited: boolean;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';
const resolveMediaUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${API_BASE_URL}${url}`;
};

export default function SmartSuggestionPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [query, setQuery] = useState('');
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [userRatings, setUserRatings] = useState<{ [key: number]: number }>({});
    const [ratingSubmitting, setRatingSubmitting] = useState<{ [key: number]: boolean }>({});

    const currentUserId = useMemo(() => (user?.id ? Number(user.id) : null), [user?.id]);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setSearched(true);
        try {
            const result = await smartSearchService.search(query);
            if (result && result.recipes) {
                const mapped = result.recipes.map(mapRecipeFromApi);
                setRecipes(mapped);
            } else {
                setRecipes([]);
            }
        } catch (error) {
            console.error(error);
            setRecipes([]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    const mapRecipeFromApi = (recipe: any): Recipe => ({
        id: recipe.id,
        title: recipe.title,
        authorName: recipe.authorName || `#${recipe.authorId}`,
        authorId: recipe.authorId || 0,
        country: recipe.countryName || '',
        difficulty: recipe.difficulty || 'EASY',
        category: recipe.categories?.[0]?.name || '',
        tags: recipe.tags?.map((t: any) => t.name) || [],
        cookingTime: recipe.cookingTime || 0,
        servingSize: recipe.servingSize || 0,
        rating: recipe.averageRating || 0,
        favoriteCount: recipe.favoriteCount ?? 0,
        comments: recipe.commentsCount || 0,
        thumbnail: resolveMediaUrl(recipe.thumbnailUrl) || '/RecipeImg.png',
        isFavorited: recipe.isFavorited || false
    });

    const updateFavoriteState = (recipes: Recipe[], recipeId: number, nextState: boolean) => {
        return recipes.map(recipe => {
            if (recipe.id !== recipeId) return recipe;
            return {
                ...recipe,
                isFavorited: nextState,
                favoriteCount: Math.max(0, (recipe.favoriteCount ?? 0) + (nextState ? 1 : -1))
            };
        });
    };

    const handleLike = async (recipeId: number) => {
        const targetRecipe = recipes.find(r => r.id === recipeId);
        if (!targetRecipe) return;

        const nextState = !targetRecipe.isFavorited;
        setRecipes(prev => updateFavoriteState(prev, recipeId, nextState));

        try {
            if (nextState) {
                await addFavorite(recipeId);
            } else {
                await removeFavorite(recipeId);
            }
        } catch (err) {
            console.error('Error toggling favorite:', err);
            setRecipes(prev => updateFavoriteState(prev, recipeId, !nextState));
        }
    };

    const handleRating = async (recipeId: number, rating: number) => {
        if (ratingSubmitting[recipeId]) return;

        setUserRatings(prev => ({ ...prev, [recipeId]: rating }));
        setRatingSubmitting(prev => ({ ...prev, [recipeId]: true }));

        try {
            await rateRecipe({ recipeId, score: rating });
        } catch (err) {
            console.error('Error saving rating:', err);
            setUserRatings(prev => {
                const updated = { ...prev };
                delete updated[recipeId]; // revert or keep previous? simplified for now
                return updated;
            });
            alert('Không thể gửi đánh giá. Vui lòng thử lại.');
        } finally {
            setRatingSubmitting(prev => {
                const { [recipeId]: _, ...rest } = prev;
                return rest;
            });
        }
    };

    const highlightText = (text: string, search: string) => {
        if (!search.trim()) return text;
        const regex = new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);
        return parts.map((part, index) => {
            if (part && part.toLowerCase() === search.toLowerCase()) {
                return <span key={index} className={styles.highlight}>{part}</span>;
            }
            return part;
        });
    };

    const navigateToDetail = (recipeId: number) => {
        navigate(`/recipes/${recipeId}`);
    };

    const navigateToAuthorProfile = (authorId: number) => {
        navigate(currentUserId === authorId ? '/my-profile' : `/profile?id=${authorId}`);
    };

    const getDifficultyText = (difficulty: string) => {
        const map: Record<string, string> = {
            EASY: 'Dễ',
            MEDIUM: 'Trung bình',
            HARD: 'Khó'
        };
        return map[difficulty] || difficulty;
    };

    const renderInteractiveStars = (recipeId: number, currentRating: number) => {
        const userRating = userRatings[recipeId] || currentRating;
        const isSubmitting = !!ratingSubmitting[recipeId];
        return (
            <div className={styles.interactiveRating}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        className={`${styles.starButton} ${star <= userRating ? styles.starActive : ''}`}
                        disabled={isSubmitting}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleRating(recipeId, star);
                        }}
                    >
                        <i className={`fa-star ${star <= userRating ? 'fa-solid' : 'fa-regular'}`}></i>
                    </button>
                ))}
                <span className={styles.ratingValue}>{userRating.toFixed(1)}</span>
            </div>
        );
    };

    return (
        <div className={styles.mainContent}>
            <section className={styles.heroSection} style={{ background: 'linear-gradient(135deg, #e0f2fe, #f0f9ff)' }}>
                <div className={styles.heroContent}>
                    <p className={styles.badge} style={{ color: '#0ea5e9' }}>AI Smart Search</p>
                    <h1>Gợi ý công thức thông minh</h1>
                    <p>
                        Nhập mô tả món ăn bạn muốn (ví dụ: "món ăn giàu protein cho bữa sáng" hoặc "món chay thanh đạm"). AI sẽ tìm kiếm các công thức phù hợp nhất cho bạn.
                    </p>
                </div>
            </section>

            <div className={pageStyles.centeredContainer} style={{ marginTop: '2rem' }}>
                <div className={styles.searchContainer} style={{ marginBottom: 0 }}>
                    <div className={pageStyles.searchGroup}>
                        <i className={`fa-solid fa-sparkles ${styles.searchIcon}`} style={{ color: '#f97316' }}></i>
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Mô tả món ăn bạn đang thèm..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        <button
                            onClick={handleSearch}
                            className={pageStyles.searchButton}
                        >
                            <i className="fa-solid fa-paper-plane"></i> Tìm kiếm
                        </button>
                    </div>
                </div>
            </div>

            <div className={styles.sectionHeader}>
                <div>
                    <h2>Kết quả tìm kiếm</h2>
                    <p>{searched ? `Tìm thấy ${recipes.length} công thức phù hợp` : 'Hãy nhập từ khóa để bắt đầu'}</p>
                </div>
            </div>

            <div className={styles.recipeGrid}>
                {loading ? (
                    <div className={styles.loading}>
                        <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '10px' }}></i>
                        Đang phân tích và tìm kiếm...
                    </div>
                ) : recipes.length === 0 && searched ? (
                    <div className={styles.emptyState}>Không tìm thấy công thức nào phù hợp với yêu cầu của bạn.</div>
                ) : (
                    recipes.map(recipe => (
                        <div className={styles.recipeCard} key={recipe.id} onClick={() => navigateToDetail(recipe.id)}>
                            <div className={styles.recipeImageWrapper}>
                                <img
                                    src={recipe.thumbnail}
                                    alt={recipe.title}
                                    className={styles.recipeImage}
                                    onError={(e) => {
                                        const img = e.target as HTMLImageElement;
                                        img.src = '/RecipeImg.png';
                                    }}
                                />
                                <div className={`${styles.difficultyBadge} ${styles[`difficulty${recipe.difficulty.charAt(0) + recipe.difficulty.slice(1).toLowerCase()}`]}`}>
                                    {getDifficultyText(recipe.difficulty)}
                                </div>
                            </div>
                            <div className={styles.recipeBody}>
                                <div className={styles.titleRow}>
                                    <h3 className={styles.recipeTitle}>{highlightText(recipe.title, query)}</h3>
                                    <button
                                        type="button"
                                        className={styles.authorInfo}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigateToAuthorProfile(recipe.authorId);
                                        }}
                                    >
                                        <i className="fa-solid fa-user"></i>
                                        <span>{recipe.authorName}</span>
                                    </button>
                                </div>
                                <div className={styles.recipeMeta}>
                                    <div className={styles.metaItem}>
                                        <i className="fa-solid fa-flag"></i> {recipe.country || '—'}
                                    </div>
                                    <div className={styles.metaItem}>
                                        <i className="fa-solid fa-clock"></i> {recipe.cookingTime}p
                                    </div>
                                    <div className={styles.metaItem}>
                                        <i className="fa-solid fa-users"></i> {recipe.servingSize}
                                    </div>
                                </div>
                                <div className={styles.recipeTags}>
                                    {recipe.tags.map((tag, idx) => (
                                        <span key={idx} className={styles.tag}>{highlightText(tag, query)}</span>
                                    ))}
                                </div>
                                <div className={styles.recipeInteractions}>
                                    <div className={styles.interactionGroup}>
                                        <div
                                            className={`${styles.interactionItem} ${styles.likeBtn} ${recipe.isFavorited ? styles.liked : ''}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleLike(recipe.id);
                                            }}
                                        >
                                            <i className={`fa-heart ${recipe.isFavorited ? 'fa-solid' : 'fa-regular'}`}></i>
                                            <span>{recipe.favoriteCount}</span>
                                        </div>
                                        <div className={`${styles.interactionItem} ${styles.commentBadge}`}>
                                            <i className="fa-regular fa-comment"></i>
                                            <span className={styles.commentCount}>{recipe.comments}</span>
                                        </div>
                                    </div>
                                    {renderInteractiveStars(recipe.id, recipe.rating)}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
