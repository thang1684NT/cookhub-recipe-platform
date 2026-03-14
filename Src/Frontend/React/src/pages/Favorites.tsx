import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/Favorites.module.scss';
import type { RecipeSummary } from '../types/profile.types';
import { fetchFavorites, removeFavorite } from '../services/favoriteService';

const PAGE_SIZE = 12;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';
const resolveMediaUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${API_BASE_URL}${url}`;
};

const Favorites = () => {
    const navigate = useNavigate();
    const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingId, setRemovingId] = useState<number | null>(null);

    const loadFavorites = async (pageNumber = page) => {
        try {
            setLoading(true);
            setError('');
            const data = await fetchFavorites(pageNumber, PAGE_SIZE);
            const normalized = (data.recipes ?? []).map(recipe => ({
                ...recipe,
                favoriteCount: recipe.favoriteCount ?? (recipe as any).likesCount ?? 0,
                commentsCount: recipe.commentsCount ?? (recipe as any).commentsCount ?? 0,
                averageRating: recipe.averageRating ?? (recipe as any).averageRating ?? 0,
            }));
            setRecipes(normalized);
            setTotalCount(data.totalCount ?? 0);
            setTotalPages(data.totalPages ?? 1);
        } catch (err) {
            console.error(err);
            setError((err as Error).message || 'Không thể tải danh sách yêu thích.');
            setRecipes([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFavorites(page);
    }, [page]);

    const handleRemove = async (recipeId: number) => {
        try {
            setRemovingId(recipeId);
            await removeFavorite(recipeId);
            setRecipes(prev => prev.filter(recipe => recipe.id !== recipeId));
            setTotalCount(prev => Math.max(prev - 1, 0));
            if (recipes.length === 1 && page > 1) {
                setPage(prev => Math.max(prev - 1, 1));
            } else {
                // reload current page to ensure pagination numbers stay correct
                await loadFavorites(page);
            }
        } catch (err) {
            console.error(err);
            alert((err as Error).message || 'Không thể xóa khỏi danh sách yêu thích.');
        } finally {
            setRemovingId(null);
        }
    };

    const stats = useMemo(() => {
        const favoritePulse = recipes.length
            ? recipes.reduce((max, recipe) => Math.max(max, recipe.favoriteCount ?? 0), 0)
            : 0;
        return [
            { label: 'Tổng số yêu thích', value: totalCount },
            { label: 'Món nổi bật', value: favoritePulse }
        ];
    }, [recipes, totalCount]);

    const renderContent = () => {
        if (loading) {
            return (
                <div className={`${styles.stateBox} ${styles.loadingState}`}>
                    <i className="fa-solid fa-spinner-third fa-spin" /> Đang tải danh sách yêu thích...
                </div>
            );
        }

        if (error) {
            return (
                <div className={styles.stateBox}>
                    <h3>Ôi! Có lỗi xảy ra</h3>
                    <p>{error}</p>
                    <button className={styles.primaryButton} onClick={() => loadFavorites(page)}>
                        <i className="fa-solid fa-rotate" /> Thử lại
                    </button>
                </div>
            );
        }

        if (!recipes.length) {
            return (
                <div className={styles.stateBox}>
                    <h3>Chưa tìm thấy công thức nào phù hợp</h3>
                    <p>Hãy thay đổi bộ lọc hoặc khám phá thêm công thức để thêm vào danh sách yêu thích.</p>
                    <button className={styles.primaryButton} onClick={() => navigate('/home')}>
                        <i className="fa-solid fa-compass" /> Khám phá công thức
                    </button>
                </div>
            );
        }

        return (
            <>
                <div className={styles.favoritesGrid}>
                    {recipes.map(recipe => (
                        <article
                            key={recipe.id}
                            className={styles.favoriteCard}
                            onClick={() => navigate(`/recipes/${recipe.id}`)}
                        >
                            <div className={styles.cardMedia}>
                                <img
                                    src={resolveMediaUrl(recipe.thumbnailUrl) || '/RecipeImg.png'}
                                    alt={recipe.title}
                                    onError={(e) => {
                                        const img = e.target as HTMLImageElement;
                                        if (!img.src.endsWith('/RecipeImg.png')) {
                                            img.src = '/RecipeImg.png';
                                        }
                                    }}
                                />
                                {recipe.difficulty && (
                                    <span className={styles.difficultyBadge}>{recipe.difficulty}</span>
                                )}
                            </div>
                            <div className={styles.cardContent}>
                                <div className={styles.cardHeader}>
                                    <h3 className={styles.cardTitle}>{recipe.title}</h3>
                                </div>
                                <div className={styles.cardAuthor}>
                                    <i className="fa-solid fa-user"></i>
                                    <span>{recipe.authorName || 'Ẩn danh'}</span>
                                </div>
                                <div className={styles.cardMeta}>
                                    <div className={styles.metaItem}>
                                        <i className="fa-solid fa-clock"></i>
                                        <span>{recipe.cookingTime ?? 0} phút</span>
                                    </div>
                                    <div className={styles.metaItem}>
                                        <i className="fa-solid fa-users"></i>
                                        <span>{recipe.servingSize ?? 0} người</span>
                                    </div>
                                    {recipe.difficulty && (
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-signal"></i>
                                            <span>{recipe.difficulty}</span>
                                        </div>
                                    )}
                                    {recipe.countryName && (
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-globe"></i>
                                            <span>{recipe.countryName}</span>
                                        </div>
                                    )}
                                </div>
                                <div className={styles.cardStats}>
                                    <div className={styles.statItem}>
                                        <i className="fa-solid fa-heart"></i>
                                        <span>{recipe.favoriteCount ?? 0}</span>
                                    </div>
                                    <div className={styles.statItem}>
                                        <i className="fa-regular fa-comment"></i>
                                        <span>{recipe.commentsCount ?? 0}</span>
                                    </div>
                                    <div className={styles.statItem}>
                                        <i className="fa-solid fa-star"></i>
                                        <span>{Number(recipe.averageRating ?? 0).toFixed(1)}</span>
                                    </div>
                                    <button
                                        className={styles.removeButton}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            handleRemove(recipe.id);
                                        }}
                                        disabled={removingId === recipe.id}
                                        aria-label="Bỏ khỏi danh sách"
                                        title="Bỏ khỏi yêu thích"
                                    >
                                        <i className="fa-solid fa-heart-crack" />
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>

                {totalPages > 1 && (
                    <div className={styles.pagination}>
                        {Array.from({ length: totalPages }, (_, index) => index + 1).map(pageNumber => (
                            <button
                                key={pageNumber}
                                className={`${styles.pageButton} ${pageNumber === page ? styles.pageButtonActive : ''}`}
                                onClick={() => setPage(pageNumber)}
                            >
                                {pageNumber}
                            </button>
                        ))}
                    </div>
                )}
            </>
        );
    };

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div className={styles.headerContent}>
                    <div className={styles.headerText}>
                        <h1>❤️ Công thức yêu thích</h1>
                        <p>Những món ăn bạn đã lưu lại để tham khảo</p>
                    </div>
                    <div className={styles.statsBar}>
                        {stats.map(stat => (
                            <div key={stat.label} className={styles.statCard}>
                                <span className={styles.statValue}>{stat.value}</span>
                                <span className={styles.statLabel}>{stat.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {renderContent()}
        </div>
    );
};

export default Favorites;
