// src/pages/Home.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { addFavorite, removeFavorite } from '../services/favoriteService';
import { rateRecipe } from '../services/ratingService';
import { getCategories, getCountries, getTags } from '../services/recipeService';
import { resolveMediaUrl } from '../utils/mediaUtils';
import { useAuth } from '../contexts/AuthContext';
import type { Category, Country, Tag } from '../types/recipe.types';
import styles from '../styles/Home.module.scss';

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

interface FilterState {
    search: string;
    countryId: string;
    difficulty: string;
    categoryId: string;
    tagId: string;
    sort: string;
}

const ITEMS_PER_PAGE = 12;

const difficultyOptions = [
    { label: 'Tất cả', value: '' },
    { label: 'Dễ', value: 'EASY' },
    { label: 'Trung bình', value: 'MEDIUM' },
    { label: 'Khó', value: 'HARD' }
];

export default function Home() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user } = useAuth();
    const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
    const [filteredRecipes, setFilteredRecipes] = useState<Recipe[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState<FilterState>(() => ({
        search: searchParams.get('search') ?? '',
        countryId: searchParams.get('countryId') ?? '',
        difficulty: searchParams.get('difficulty') ?? '',
        categoryId: searchParams.get('categoryId') ?? '',
        tagId: searchParams.get('tagId') ?? '',
        sort: searchParams.get('sort') ?? ''
    }));
    const latestRequestRef = useRef(0);
    const [userRatings, setUserRatings] = useState<{ [key: number]: number }>({});
    const [ratingSubmitting, setRatingSubmitting] = useState<{ [key: number]: boolean }>({});
    const currentUserId = useMemo(() => (user?.id ? Number(user.id) : null), [user?.id]);
    
    // Filter options
    const [categories, setCategories] = useState<Category[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [showFilters, setShowFilters] = useState(false);

    const overviewStats = useMemo(() => {
        if (!allRecipes.length) return { total: 0, favorites: 0, rating: 0 };
        const totalFavorites = allRecipes.reduce((sum, r) => sum + (r.favoriteCount || 0), 0);
        const avgRating = allRecipes.reduce((sum, r) => sum + (r.rating || 0), 0) / allRecipes.length;
        return {
            total: allRecipes.length,
            favorites: totalFavorites,
            rating: Number(avgRating.toFixed(1))
        };
    }, [allRecipes]);

    // ============================================
    // LOAD RECIPES ON MOUNT
    // ============================================
    useEffect(() => {
        if (!apiClient.isAuthenticated()) {
            navigate('/');
            return;
        }
    }, [navigate]);

    useEffect(() => {
        if (!apiClient.isAuthenticated()) {
            return;
        }

        setFilters({
            search: searchParams.get('search') ?? '',
            countryId: searchParams.get('countryId') ?? '',
            difficulty: searchParams.get('difficulty') ?? '',
            categoryId: searchParams.get('categoryId') ?? '',
            tagId: searchParams.get('tagId') ?? '',
            sort: searchParams.get('sort') ?? ''
        });
    }, [searchParams]);

    // Load filter options
    useEffect(() => {
        const loadFilterOptions = async () => {
            try {
                const [categoryData, tagData, countryData] = await Promise.all([
                    getCategories(),
                    getTags(),
                    getCountries()
                ]);
                setCategories(categoryData);
                setTags(tagData);
                setCountries(countryData);
            } catch (error) {
                console.error('Error loading filter options:', error);
            }
        };
        loadFilterOptions();
    }, []);


    // ============================================
    // MAP API RECIPE TO UI FORMAT
    // ============================================
    const mapRecipeFromApi = (recipe: any): Recipe => ({
        id: recipe.id,
        title: recipe.title,
        authorName: recipe.authorName || `#${recipe.authorId}`,
        authorId: recipe.authorId || 0,
        country: recipe.countryName || '',
        difficulty: recipe.difficulty || 'EASY',
        category: recipe.categories?.[0] || '',
        tags: recipe.tags || [],
        cookingTime: recipe.cookingTime || 0,
        servingSize: recipe.servingSize || 0,
        rating: recipe.averageRating || 0,
        favoriteCount: recipe.favoriteCount ?? recipe.likesCount ?? 0,
        comments: recipe.commentsCount || 0,
        thumbnail: resolveMediaUrl(recipe.thumbnailUrl) || '/RecipeImg.png',
        isFavorited: recipe.isFavorited || false
    });

    // Helper function to build URLSearchParams from filters
    const buildSearchParams = (customFilters?: Partial<FilterState>) => {
        const params = new URLSearchParams();
        const filterState = customFilters || filters;
        if (filterState.search) params.set('search', filterState.search);
        if (filterState.countryId) params.set('countryId', filterState.countryId);
        if (filterState.difficulty) params.set('difficulty', filterState.difficulty);
        if (filterState.categoryId) params.set('categoryId', filterState.categoryId);
        if (filterState.tagId) params.set('tagId', filterState.tagId);
        if (filterState.sort) params.set('sort', filterState.sort);
        return params;
    };

    // ============================================
    // APPLY FILTERS
    // ============================================
    const applyFilters = async () => {
        if (!apiClient.isAuthenticated()) {
            setFilteredRecipes([]);
            return;
        }

        const requestId = ++latestRequestRef.current;

        try {
            const params = new URLSearchParams({
                page: '1',
                pageSize: '100'
            });

            if (filters.search) params.append('search', filters.search);
            if (filters.difficulty) params.append('difficulty', filters.difficulty);
            if (filters.categoryId) params.append('categoryId', filters.categoryId);
            if (filters.tagId) params.append('tagId', filters.tagId);
            if (filters.countryId) params.append('countryId', filters.countryId);
            if (filters.sort) params.append('sortBy', filters.sort);

            const result = await apiClient.get<any>(`/api/recipes?${params.toString()}`);

            if (result.status === 200 && result.data?.recipes) {
                let filtered = result.data.recipes.map(mapRecipeFromApi);


                if (requestId === latestRequestRef.current) {
                    setError('');
                    const sorted = applyClientSort(filtered, filters.sort);
                    setAllRecipes(sorted);
                    setFilteredRecipes(sorted);
                    setCurrentPage(1);
                }
            }
        } catch (error) {
            console.error('Error applying filters:', error);
            // Fallback to client-side filtering
            let filtered = allRecipes;

            if (filters.search) {
                filtered = filtered.filter(r =>
                    r.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                    r.tags.some(t => t.toLowerCase().includes(filters.search.toLowerCase()))
                );
            }
            if (filters.difficulty) {
                filtered = filtered.filter(r => r.difficulty === filters.difficulty);
            }
            if (filters.categoryId) {
                filtered = filtered.filter(r => r.category === filters.categoryId);
            }

            const sorted = applyClientSort(filtered, filters.sort);

            if (requestId === latestRequestRef.current) {
                setError('Không thể tải công thức, đang dùng dữ liệu đã có.');
                setFilteredRecipes(sorted);
                setCurrentPage(1);
            }
        }
    };

    const applyClientSort = (recipes: Recipe[], sortKey: string) => {
        if (!sortKey) return recipes;
        const list = [...recipes];
        switch (sortKey) {
            case 'POPULAR':
                return list.sort((a, b) => (b.favoriteCount || 0) - (a.favoriteCount || 0));
            case 'RATING':
                return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            case 'OLDEST':
                return list.sort((a, b) => a.id - b.id);
            case 'RECENT':
            default:
                return list.sort((a, b) => b.id - a.id);
        }
    };

    // Apply filters when filter state changes
    useEffect(() => {
        setLoading(true);
        applyFilters().finally(() => setLoading(false));
    }, [filters]);

    const updateFavoriteState = (recipes: Recipe[], recipeId: number, nextState: boolean) => {
        let hasChanges = false;
        const updated = recipes.map(recipe => {
            if (recipe.id !== recipeId) return recipe;
            hasChanges = true;
            return {
                ...recipe,
                isFavorited: nextState,
                favoriteCount: Math.max(0, (recipe.favoriteCount ?? 0) + (nextState ? 1 : -1))
            };
        });
        return hasChanges ? updated : recipes;
    };

    // ============================================
    // HANDLE LIKE/FAVORITE
    // ============================================
    const handleLike = async (recipeId: number) => {
        const targetRecipe = allRecipes.find(r => r.id === recipeId) || filteredRecipes.find(r => r.id === recipeId);
        if (!targetRecipe) return;

        const nextState = !targetRecipe.isFavorited;

        const syncFavoriteState = (state: boolean) => {
            setAllRecipes(prev => updateFavoriteState(prev, recipeId, state));
            setFilteredRecipes(prev => updateFavoriteState(prev, recipeId, state));
        };

        syncFavoriteState(nextState);

        try {
            if (nextState) {
                await addFavorite(recipeId);
            } else {
                await removeFavorite(recipeId);
            }
        } catch (err) {
            console.error('Error toggling favorite:', err);
            syncFavoriteState(!nextState);
        }
    };

    const handleRating = async (recipeId: number, rating: number) => {
        if (ratingSubmitting[recipeId]) return;

        const targetRecipe = allRecipes.find(r => r.id === recipeId) || filteredRecipes.find(r => r.id === recipeId);
        if (!targetRecipe) return;

        const previousUserRating = userRatings[recipeId];

        setUserRatings(prev => ({ ...prev, [recipeId]: rating }));
        setRatingSubmitting(prev => ({ ...prev, [recipeId]: true }));

        try {
            await rateRecipe({ recipeId, score: rating });
        } catch (err) {
            console.error('Error saving rating:', err);
            setUserRatings(prev => {
                const updated = { ...prev };
                if (previousUserRating != null) {
                    updated[recipeId] = previousUserRating;
                } else {
                    delete updated[recipeId];
                }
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


    // ============================================
    // PAGINATION
    // ============================================
    const totalPages = Math.ceil(filteredRecipes.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const recipesToShow = filteredRecipes.slice(start, end);

    // ============================================
    // RENDER INTERACTIVE STARS
    // ============================================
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

    // ============================================
    // DIFFICULTY BADGE COLOR
    // ============================================
    const getDifficultyText = (difficulty: string) => {
        const map: Record<string, string> = {
            EASY: 'Dễ',
            MEDIUM: 'Trung bình',
            HARD: 'Khó'
        };
        return map[difficulty] || difficulty;
    };

    // ============================================
    // HIGHLIGHT SEARCH TEXT
    // ============================================
    const highlightText = (text: string, search: string) => {
        if (!search.trim()) return text;

        const regex = new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);

        return parts.map((part, index) => {
            // Check if this part matches the search term (case insensitive)
            if (part && part.toLowerCase() === search.toLowerCase()) {
                return <span key={index} className={styles.highlight}>{part}</span>;
            }
            return part;
        });
    };

    // ============================================
    // RECIPE CARD COMPONENT
    // ============================================
    const navigateToAuthorProfile = (authorId: number) => {
        if (!authorId) return;
        if (currentUserId === authorId) {
            navigate('/my-profile');
            return;
        }
        navigate(`/profile?id=${authorId}`);
    };

    const RecipeCard = ({ recipe }: { recipe: Recipe }) => (
        <div className={styles.recipeCard} onClick={() => navigateToDetail(recipe.id)}>
            <div className={styles.recipeImageWrapper}>
                <img
                    src={recipe.thumbnail || "/placeholder.svg"}
                    alt={recipe.title}
                    className={styles.recipeImage}
                    onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (!img.src.endsWith('/RecipeImg.png')) {
                            img.src = '/RecipeImg.png';
                        }
                    }}
                />
                <div className={`${styles.difficultyBadge} ${styles[`difficulty${recipe.difficulty.charAt(0) + recipe.difficulty.slice(1).toLowerCase()}`]}`}>
                    {getDifficultyText(recipe.difficulty)}
                </div>
            </div>
            <div className={styles.recipeBody}>
                <div className={styles.titleRow}>
                    <h3 className={styles.recipeTitle}>{highlightText(recipe.title, filters.search)}</h3>
                    <button
                        type="button"
                        className={styles.authorInfo}
                        onClick={(e) => {
                            e.stopPropagation();
                            navigateToAuthorProfile(recipe.authorId);
                        }}
                        aria-label={`Xem hồ sơ của ${recipe.authorName}`}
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
                    {recipe.tags.map(tag => (
                        <span key={tag} className={styles.tag}>{highlightText(tag, filters.search)}</span>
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
    );

    const navigateToDetail = (recipeId: number) => {
        const prefillRating = userRatings[recipeId];
        navigate(`/recipes/${recipeId}`, {
            state: prefillRating ? { prefillRating } : undefined
        });
    };

    // ============================================
    // RENDER
    // ============================================
    return (
        <div className={styles.mainContent}>
            <section className={styles.heroSection}>
                <div className={styles.heroContent}>
                    <p className={styles.badge}>CookHub Collections</p>
                    <h1>Khám phá cảm hứng nấu ăn mỗi ngày</h1>
                    <p>
                        Tìm kiếm công thức theo khẩu vị, quốc gia hoặc độ khó chỉ với vài thao tác. Hơn {overviewStats.total} món ăn được cộng đồng chia sẻ.
                    </p>
                    <div className={styles.heroActions}>
                        <button className={styles.primaryAction} onClick={() => navigate('/create')}>
                            <i className="fa-solid fa-plus"></i> Tạo công thức mới
                        </button>
                        <button className={styles.secondaryAction} onClick={() => navigate('/top-recipes')}>
                            <i className="fa-solid fa-fire"></i> Top công thức
                        </button>
                    </div>
                </div>
                <div className={styles.heroStats}>
                    <div>
                        <span>Công thức hiện có</span>
                        <strong>{overviewStats.total}</strong>
                    </div>
                    <div>
                        <span>Lượt yêu thích</span>
                        <strong>{overviewStats.favorites}</strong>
                    </div>
                    <div>
                        <span>Đánh giá trung bình</span>
                        <strong>{overviewStats.rating}</strong>
                    </div>
                </div>
            </section>


            <div className={styles.searchSection}>
                <div className={styles.searchContainer}>
                    <div className={styles.searchInputWrapper}>
                        <i className={`fa-solid fa-magnifying-glass ${styles.searchIcon}`}></i>
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Tìm tên món, nguyên liệu hoặc tác giả..."
                            value={filters.search}
                            onChange={(e) => {
                                const newFilters = { ...filters, search: e.target.value };
                                setFilters(newFilters);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    setSearchParams(buildSearchParams(), { replace: true });
                                }
                            }}
                        />
                    </div>
                    <button
                        type="button"
                        className={styles.searchButton}
                        onClick={() => {
                            setSearchParams(buildSearchParams(), { replace: true });
                        }}
                        aria-label="Search"
                    >
                        Tìm Kiếm
                    </button>
                </div>
            </div>

            <div className={styles.sectionHeader}>
                <h2>Công thức phổ biến</h2>
                <div className={styles.filterHeader}>
                    <button 
                        className={styles.filterToggleBtn}
                        onClick={() => setShowFilters(!showFilters)}
                        aria-label="Toggle filters"
                    >
                        <i className={`fa-solid fa-filter ${styles.filterIcon}`}></i>
                        <span>Bộ lọc</span>
                        {(filters.search || filters.countryId || filters.difficulty || filters.categoryId || filters.tagId || filters.sort) && (
                            <span className={styles.activeFilterBadge}></span>
                        )}
                    </button>
                    {(filters.search || filters.countryId || filters.difficulty || filters.categoryId || filters.tagId || filters.sort) && (
                        <button 
                            className={styles.clearFilterBtn} 
                            onClick={() => {
                                setSearchParams(new URLSearchParams(), { replace: true });
                                navigate('/home');
                            }}
                            title="Xóa tất cả bộ lọc"
                        >
                            <i className="fa-solid fa-times"></i>
                        </button>
                    )}
                </div>
            </div>
            {showFilters && (
                <div className={styles.filterSection}>
                    <select 
                        className={styles.filterSelect}
                        value={filters.categoryId || ""}
                        onChange={(e) => {
                            const newFilters = { ...filters, categoryId: e.target.value };
                            setFilters(newFilters);
                            setSearchParams(buildSearchParams(newFilters), { replace: true });
                        }}
                        title="Lọc theo danh mục"
                    >
                        <option value="">📂 Danh mục</option>
                        {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                    </select>
                    <select 
                        className={styles.filterSelect}
                        value={filters.tagId || ""}
                        onChange={(e) => {
                            const newFilters = { ...filters, tagId: e.target.value };
                            setFilters(newFilters);
                            setSearchParams(buildSearchParams(newFilters), { replace: true });
                        }}
                        title="Lọc theo tag"
                    >
                        <option value="">🏷️ Tag</option>
                        {tags.map(tag => (
                            <option key={tag.id} value={tag.id}>{tag.name}</option>
                        ))}
                    </select>
                    <select 
                        className={styles.filterSelect}
                        value={filters.countryId || ""}
                        onChange={(e) => {
                            const newFilters = { ...filters, countryId: e.target.value };
                            setFilters(newFilters);
                            setSearchParams(buildSearchParams(newFilters), { replace: true });
                        }}
                        title="Lọc theo quốc gia"
                    >
                        <option value="">🌍 Quốc gia</option>
                        {countries.map(country => (
                            <option key={country.id} value={country.id}>{country.name}</option>
                        ))}
                    </select>
                    <select 
                        className={styles.filterSelect}
                        value={filters.difficulty || ""}
                        onChange={(e) => {
                            const newFilters = { ...filters, difficulty: e.target.value };
                            setFilters(newFilters);
                            setSearchParams(buildSearchParams(newFilters), { replace: true });
                        }}
                        title="Lọc theo độ khó"
                    >
                        {difficultyOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            )}

            <div className={styles.recipeGrid}>
                {loading ? (
                    <div className={styles.loading}>Đang tải...</div>
                ) : error ? (
                    <div className={styles.emptyState}>{error}</div>
                ) : recipesToShow.length === 0 ? (
                    <div className={styles.emptyState}>
                        {filters.search || filters.categoryId || filters.tagId || filters.countryId || filters.difficulty
                            ? 'Không tìm thấy công thức nào phù hợp. Hãy thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.'
                            : 'Không tìm thấy công thức nào. Hãy thử điều chỉnh bộ lọc.'}
                    </div>
                ) : (
                    recipesToShow.map(recipe => (
                        <RecipeCard key={recipe.id} recipe={recipe} />
                    ))
                )}
            </div>

            {/* Load More Button */}
            {currentPage < totalPages && (
                <div className={styles.loadMore}>
                    <button
                        className={styles.btnLoadMore}
                        onClick={() => {
                            setCurrentPage(prev => prev + 1);
                            setTimeout(() => {
                                document.getElementById('recipeGrid')?.scrollIntoView({ behavior: 'smooth' });
                            }, 100);
                        }}
                    >
                        Xem thêm
                    </button>
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className={styles.pagination}>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <button
                            key={page}
                            className={`${styles.pageBtn} ${page === currentPage ? styles.active : ''}`}
                            onClick={() => {
                                setCurrentPage(page);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                        >
                            {page}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
