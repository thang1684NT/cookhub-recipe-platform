import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { resolveDashboardPath } from '../router/routes';
import { apiClient } from '../services/apiClient';
import { addFavorite, removeFavorite } from '../services/favoriteService';
import { resolveMediaUrl } from '../utils/mediaUtils';
import styles from '../styles/TopRecipes.module.scss';

interface RecipeSummary {
    id: number;
    title: string;
    description?: string;
    thumbnailUrl?: string;
    authorName?: string;
    difficulty?: string;
    cookingTime?: number;
    servingSize?: number;
    favoriteCount?: number;
    averageRating?: number;
    commentsCount?: number;
    isFavorited?: boolean;
    countryName?: string;
}

type SortOption = 'LIKES' | 'RATING' | 'COMMENTS' | 'RECENT';

const SORT_OPTIONS: { label: string; value: SortOption; icon: string }[] = [
    { label: 'Đánh giá cao', value: 'RATING', icon: 'fa-star' },
    { label: 'Nhiều tim nhất', value: 'LIKES', icon: 'fa-heart' },
    { label: 'Nhiều bình luận', value: 'COMMENTS', icon: 'fa-comment' },
    { label: 'Mới nhất', value: 'RECENT', icon: 'fa-clock' }
];

const PAGE_SIZE = 20;

const TopRecipes = () => {
    const navigate = useNavigate();
    const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [sortBy, setSortBy] = useState<SortOption>('RATING');
    const [page, setPage] = useState(1);
    const [favoriteLoadingId, setFavoriteLoadingId] = useState<number | null>(null);

    useEffect(() => {
        const loadRecipes = async () => {
            try {
                setLoading(true);
                setError('');
                const params = new URLSearchParams({ limit: '50' });
                params.append('sortBy', sortBy);

                const response = await apiClient.get(`/api/recipes/top?${params.toString()}`);
                if (response.status !== 200 || !response.data) {
                    throw new Error(response.message || 'Không thể lấy dữ liệu');
                }

                const mapped = (response.data ?? []).map((recipe: any) => ({
                    id: recipe.id,
                    title: recipe.title,
                    description: recipe.description,
                    thumbnailUrl: resolveMediaUrl(recipe.thumbnailUrl),
                    authorName: recipe.authorName,
                    difficulty: recipe.difficulty,
                    cookingTime: recipe.cookingTime,
                    servingSize: recipe.servingSize,
                    favoriteCount: recipe.favoriteCount ?? recipe.likesCount ?? 0,
                    averageRating: recipe.averageRating ?? 0,
                    commentsCount: recipe.commentsCount ?? 0,
                    isFavorited: recipe.isFavorited ?? false,
                    countryName: recipe.countryName
                }));

                const filtered = mapped.filter((item: RecipeSummary) => {
                    switch (sortBy) {
                        case 'LIKES':
                            return (item.favoriteCount ?? 0) > 0;
                        case 'RATING':
                            return (item.averageRating ?? 0) > 0;
                        case 'COMMENTS':
                            return (item.commentsCount ?? 0) > 0;
                        default:
                            return true;
                    }
                });

                setRecipes(filtered.length > 0 ? filtered : mapped);
                setPage(1);
            } catch (err) {
                console.error(err);
                setError('Không thể tải danh sách top công thức. Vui lòng thử lại.');
                setRecipes([]);
            } finally {
                setLoading(false);
            }
        };

        loadRecipes();
    }, [sortBy]);

    const totalPages = Math.max(1, Math.ceil(recipes.length / PAGE_SIZE));
    
    const pagedRecipes = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return recipes.slice(start, start + PAGE_SIZE);
    }, [recipes, page]);

    const startIndex = (page - 1) * PAGE_SIZE;

    const updateRecipeFavoriteState = (recipeId: number, nextState: boolean) => {
        setRecipes(prev =>
            prev.map(recipe =>
                recipe.id === recipeId
                    ? {
                        ...recipe,
                        isFavorited: nextState,
                        favoriteCount: Math.max(0, (recipe.favoriteCount ?? 0) + (nextState ? 1 : -1))
                    }
                    : recipe
            )
        );
    };

    const handleToggleFavorite = async (recipeId: number) => {
        const target = recipes.find(r => r.id === recipeId);
        if (!target) return;

        const nextState = !target.isFavorited;
        setFavoriteLoadingId(recipeId);
        updateRecipeFavoriteState(recipeId, nextState);

        try {
            if (nextState) {
                await addFavorite(recipeId);
            } else {
                await removeFavorite(recipeId);
            }
        } catch (err) {
            console.error('Failed to toggle favorite on top recipe:', err);
            updateRecipeFavoriteState(recipeId, !nextState);
            alert('Không thể cập nhật yêu thích. Vui lòng thử lại.');
        } finally {
            setFavoriteLoadingId(null);
        }
    };

    const getSortMetric = (recipe: RecipeSummary) => {
        switch (sortBy) {
            case 'LIKES':
                return recipe.favoriteCount ?? 0;
            case 'RATING':
                return Number(recipe.averageRating ?? 0).toFixed(1);
            case 'COMMENTS':
                return recipe.commentsCount ?? 0;
            default:
                return null;
        }
    };

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <div className={styles.titleGroup}>
                        <div className={styles.eyebrow}>🏆 Bảng xếp hạng</div>
                        <h1>Top công thức nổi bật</h1>
                        <p>Khám phá những công thức được yêu thích và đánh giá cao nhất trong cộng đồng.</p>
                    </div>
                    <div className={styles.stats}>
                        <div className={styles.statCard}>
                            <div className={styles.statValue}>{recipes.length}</div>
                            <div className={styles.statLabel}>Công thức</div>
                        </div>
                    </div>
                </div>
                <div className={styles.controls}>
                    <div className={styles.controlLabel}>Sắp xếp theo:</div>
                    <div className={styles.buttonGroup}>
                        {SORT_OPTIONS.map(option => (
                            <button
                                key={option.value}
                                className={`${styles.sortButton} ${option.value === sortBy ? styles.active : ''}`}
                                onClick={() => setSortBy(option.value)}
                            >
                                <i className={`fa-solid ${option.icon}`}></i>
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {loading ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-spinner-third fa-spin" />
                    <h3>Đang tải dữ liệu...</h3>
                </div>
            ) : error ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-circle-exclamation" />
                    <h3>Ôi! Có lỗi xảy ra</h3>
                    <p>{error}</p>
                </div>
            ) : pagedRecipes.length === 0 ? (
                <div className={styles.stateBox}>
                    <i className="fa-solid fa-inbox" />
                    <h3>Không có công thức nào</h3>
                    <p>Chưa có công thức nào phù hợp với tiêu chí sắp xếp này.</p>
                </div>
            ) : (
                <>
                    <div className={styles.recipeList}>
                        {pagedRecipes.map((recipe, index) => (
                            <article
                                key={recipe.id}
                                className={styles.recipeCard}
                                onClick={() => navigate(resolveDashboardPath(`recipes/${recipe.id}`))}
                            >
                                <div className={styles.rankNumber}>
                                    <span className={styles.rankValue}>#{startIndex + index + 1}</span>
                                </div>
                                <div className={styles.cardImage}>
                                    <img
                                        src={recipe.thumbnailUrl || '/RecipeImg.png'}
                                        alt={recipe.title}
                                        onError={(e) => {
                                            const img = e.target as HTMLImageElement;
                                            if (!img.src.endsWith('/RecipeImg.png')) {
                                                img.src = '/RecipeImg.png';
                                            }
                                        }}
                                    />
                                    {recipe.difficulty && (
                                        <div className={styles.difficultyBadge}>{recipe.difficulty}</div>
                                    )}
                                </div>

                                <div className={styles.cardContent}>
                                    <div className={styles.cardHeader}>
                                        <h3 className={styles.cardTitle}>{recipe.title}</h3>
                                    </div>

                                    {recipe.description && (
                                        <p className={styles.cardDescription}>{recipe.description}</p>
                                    )}

                                    {recipe.authorName && (
                                        <div className={styles.authorInfo}>
                                            <i className="fa-solid fa-user" />
                                            <span>{recipe.authorName}</span>
                                        </div>
                                    )}

                                    <div className={styles.cardMeta}>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-clock" />
                                            <span>{recipe.cookingTime ?? 0} phút</span>
                                        </div>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-users" />
                                            <span>{recipe.servingSize ?? 0} người</span>
                                        </div>
                                        {recipe.countryName && (
                                            <div className={styles.metaItem}>
                                                <i className="fa-solid fa-globe" />
                                                <span>{recipe.countryName}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className={styles.cardStats}>
                                        {getSortMetric(recipe) !== null && (
                                            <div className={styles.metricBadge}>
                                                <i className={`fa-solid ${SORT_OPTIONS.find(o => o.value === sortBy)?.icon || ''}`}></i>
                                                {getSortMetric(recipe)}
                                            </div>
                                        )}
                                        <button
                                            className={`${styles.likeButton} ${recipe.isFavorited ? styles.liked : ''}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (favoriteLoadingId !== recipe.id) {
                                                    handleToggleFavorite(recipe.id);
                                                }
                                            }}
                                            disabled={favoriteLoadingId === recipe.id}
                                        >
                                            <i className={`fa-heart ${recipe.isFavorited ? 'fa-solid' : 'fa-regular'}`}></i>
                                            <span>{recipe.favoriteCount ?? 0}</span>
                                        </button>
                                        <div className={styles.statItem}>
                                            <i className="fa-regular fa-comment" />
                                            <span>{recipe.commentsCount ?? 0}</span>
                                        </div>
                                        <div className={styles.statItem}>
                                            <i className="fa-solid fa-star" />
                                            <span>{Number(recipe.averageRating ?? 0).toFixed(1)}</span>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className={styles.pagination}>
                            <button
                                className={styles.pageNav}
                                onClick={() => {
                                    if (page > 1) {
                                        setPage(page - 1);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }
                                }}
                                disabled={page === 1}
                            >
                                <i className="fa-solid fa-chevron-left" />
                            </button>
                            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(pageNumber => (
                                <button
                                    key={pageNumber}
                                    className={`${styles.pageButton} ${page === pageNumber ? styles.active : ''}`}
                                    onClick={() => {
                                        setPage(pageNumber);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                >
                                    {pageNumber}
                                </button>
                            ))}
                            <button
                                className={styles.pageNav}
                                onClick={() => {
                                    if (page < totalPages) {
                                        setPage(page + 1);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }
                                }}
                                disabled={page === totalPages}
                            >
                                <i className="fa-solid fa-chevron-right" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default TopRecipes;
