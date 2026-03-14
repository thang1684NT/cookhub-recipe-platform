import React, { Component, useEffect, useMemo, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
    approveModeratorRecipe,
    getModeratorRecipeDetail,
    getModeratorRecipes,
    rejectModeratorRecipe,
    type RecipeQuery
} from '../../services/moderatorService';
import { getCategories } from '../../services/recipeService';
import type { Category } from '../../types/recipe.types';
import type { ModeratorRecipeDetail, ModeratorRecipeSummary } from '../../types/moderator.types';
import styles from '../../styles/ModeratorRecipes.module.scss';
import detailStyles from '../../styles/RecipeDetail.module.scss';
import layoutStyles from '../../styles/CreateRecipe.module.scss';
import { resolveMediaUrl } from '../../utils/mediaUtils';
import { getDifficultyText, getStatusText } from '../../utils/formatUtils';

const statusOptions: { label: string; value: RecipeQuery['status'] }[] = [
    { label: 'Tất cả', value: 'all' },
    { label: 'Đang chờ duyệt', value: 'pending' },
    { label: 'Đã duyệt', value: 'approved' },
    { label: 'Đã từ chối', value: 'rejected' },
    { label: 'Bị báo cáo', value: 'reported' }
];

// ErrorBoundary component to catch runtime errors in child components
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
    constructor(props: { children: ReactNode }) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(_error: Error) {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return <div className={styles.state}>Đã xảy ra lỗi trong quá trình hiển thị danh sách công thức.</div>;
        }
        return this.props.children;
    }
}

const ModeratorRecipes = () => {
    /**
     * List of recipe summaries shown in the moderator grid.
     * Each item is a lightweight summary used for the card view.
     */
    const [recipes, setRecipes] = useState<ModeratorRecipeSummary[]>([]);

    /**
     * Paging state: `page` is current page (1-based), `pageSize` controls page size.
     * The server is queried with these values and returns a paged list.
     */
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [total, setTotal] = useState(0);

    /**
     * Filter state used to query the server.
     * - `statusFilter` maps to backend status (converted to uppercase before sending).
     * - `categoryFilter` is the selected category id or empty string for "all".
     * - `sortOrder` instructs the server how to sort results when supported.
     * Filters are combined (AND) when building the query for the server.
     */
    const [statusFilter, setStatusFilter] = useState<RecipeQuery['status']>('all');
    const [categoryFilter, setCategoryFilter] = useState<number | ''>('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

    // Cached category list used to populate the category dropdown.
    const [categories, setCategories] = useState<Category[]>([]);

    // Optional free-text search (not currently rendered in UI but supported by the service).
    // Kept as a placeholder for future search UI; remove if not needed.
    const [search] = useState('');

    // Simple UI state flags for loading and error presentation.
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    /**
     * Detail pane state: when `selectedRecipe` is non-null the detail drawer is shown.
     * - `detailLoading` tracks loading of the detail payload.
     * - `actionLoading` disables approve/reject actions while the server call is inflight.
     */
    const [selectedRecipe, setSelectedRecipe] = useState<ModeratorRecipeDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const fetchedCategories = await getCategories();
                setCategories(fetchedCategories);
            } catch (err) {
                console.error("Failed to load categories", err);
                // Optionally set an error state to show in the UI
            }
        };
        fetchCategories();
    }, []);


    const loadRecipes = async () => {
        try {
            setLoading(true);
            setError('');
            const data = await getModeratorRecipes({
                page,
                pageSize,
                status: statusFilter,
                search: search.trim() || undefined,
                categoryId: categoryFilter || undefined,
                sortBy: sortOrder
            });
            // Defensive: ensure we have an array
            let items = Array.isArray(data.data) ? data.data.slice() : [];

            // Client-side category filter fallback: some backends may ignore categoryId.
            // We only apply this fallback when the backend didn't provide category info in the summaries.
            if (categoryFilter !== '') {
                const hasCategoryInfo = items.some((r: any) => typeof r.categoryId !== 'undefined' || (Array.isArray(r.categories) && r.categories.length > 0));
                // If the server returned category info we can safely filter client-side; otherwise skip filtering (server likely applied it).
                if (hasCategoryInfo) {
                    const selectedId = Number(categoryFilter);
                    const selectedCat = categories.find(c => c.id === selectedId);
                    const selectedName = selectedCat ? String(selectedCat.name).toLowerCase() : undefined;

                    items = items.filter((r: any) => {
                        if (r.categoryId !== undefined && Number(r.categoryId) === selectedId) return true;
                        if (Array.isArray(r.categories) && r.categories.some((c: any) => Number(c.id) === selectedId)) return true;
                        if (selectedName) {
                            if (Array.isArray(r.categories) && r.categories.some((c: any) => String(c.name).toLowerCase() === selectedName)) return true;
                            if (String(r.authorUsername || '').toLowerCase() === selectedName) return true; // unlikely but harmless
                        }
                        return false;
                    });
                }
            }

            // Client-side sort fallback using createdAt if backend doesn't sort
            items.sort((a, b) => {
                const ta = new Date(a.createdAt).getTime();
                const tb = new Date(b.createdAt).getTime();
                return sortOrder === 'newest' ? tb - ta : ta - tb;
            });

            setRecipes(items);
            setTotal(data.total);
        } catch (err) {
            console.error(err);
            setError((err as Error).message || 'Không thể tải danh sách.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Reload recipe list whenever a filter, sort or the page changes.
        // This implements the AND semantics: all filter values are sent together.
        loadRecipes();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [statusFilter, page, categoryFilter, sortOrder]);

    /**
     * Helper: close detail view and refresh list from server.
     * Used after approve/reject actions to show updated list state.
     */
    const refreshAndReset = async () => {
        setSelectedRecipe(null);
        await loadRecipes();
    };

    /**
     * Load full recipe detail for the selected recipe and open the drawer.
     * This payload contains categories, tags, steps, images and other rich metadata.
     */
    const handleViewDetail = async (id: number) => {
        try {
            setDetailLoading(true);
            const detail = await getModeratorRecipeDetail(id);
            setSelectedRecipe(detail);
        } catch (err) {
            alert((err as Error).message || 'Không thể tải chi tiết.');
        } finally {
            setDetailLoading(false);
        }
    };

    /**
     * Approve the currently selected recipe.
     * - Confirms with the moderator, calls the approve API and refreshes the list.
     */
    const handleApprove = async () => {
        if (!selectedRecipe) return;
        if (!window.confirm('Xác nhận duyệt công thức này?')) return;
        try {
            setActionLoading(true);
            await approveModeratorRecipe(selectedRecipe.id);
            alert('Đã duyệt công thức.');
            await refreshAndReset();
        } catch (err) {
            alert((err as Error).message || 'Không thể duyệt công thức.');
        } finally {
            setActionLoading(false);
        }
    };

    /** Approve directly from a recipe card in the grid (no detail drawer). */
    const handleApproveFromCard = async (recipeId: number) => {
        if (!window.confirm('Xác nhận duyệt công thức này?')) return;
        try {
            setActionLoading(true);
            await approveModeratorRecipe(recipeId);
            alert('Đã duyệt công thức.');
            await refreshAndReset();
        } catch (err) {
            alert((err as Error).message || 'Không thể duyệt công thức.');
        } finally {
            setActionLoading(false);
        }
    };

    /**
     * Reject the currently selected recipe. Prompts moderator for a reason which
     * is sent to the backend and may be forwarded to the author.
     */
    const handleReject = async () => {
        if (!selectedRecipe) return;
        const reason = window.prompt('Nhập lý do từ chối', 'Nội dung chưa phù hợp');
        if (!reason) return;
        try {
            setActionLoading(true);
            await rejectModeratorRecipe(selectedRecipe.id, reason);
            alert('Đã từ chối công thức.');
            await refreshAndReset();
        } catch (err) {
            alert((err as Error).message || 'Không thể từ chối công thức.');
        } finally {
            setActionLoading(false);
        }
    };

    /** Reject directly from the card list (prompts for a reason). */
    const handleRejectFromCard = async (recipeId: number) => {
        const reason = window.prompt('Nhập lý do từ chối', 'Nội dung chưa phù hợp');
        if (!reason) return;
        try {
            setActionLoading(true);
            await rejectModeratorRecipe(recipeId, reason);
            alert('Đã từ chối công thức.');
            await refreshAndReset();
        } catch (err) {
            alert((err as Error).message || 'Không thể từ chối công thức.');
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <ErrorBoundary>
            <div className={styles.page}>
                <header className={styles.header}>
                    <div>
                        <h1>Duyệt Bài Đăng</h1>
                        <p>Kiểm duyệt các công thức mới được đăng</p>
                    </div>
                </header>

                <div className={styles.filterBar}>
                    <div className={styles.filterGroup}>
                        <label>Trạng Thái:</label>
                        <select
                            className={styles.filterSelect}
                            value={statusFilter || 'all'}
                            onChange={(e) => {
                                setStatusFilter(e.target.value as RecipeQuery['status']);
                                setPage(1);
                            }}
                        >
                            <option value="all">Tất Cả</option>
                            {statusOptions.filter(o => o.value !== 'all').map(option => (
                                <option key={option.value} value={option.value || 'all'}>{option.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.filterGroup}>
                        <label>Danh Mục:</label>
                        <select
                            className={styles.filterSelect}
                            // Use string values for option elements and parse to number on change
                            value={categoryFilter === '' ? '' : String(categoryFilter)}
                            onChange={(e) => {
                                const v = e.target.value;
                                setCategoryFilter(v ? Number(v) : '');
                                setPage(1);
                            }}
                        >
                            <option value="">Tất Cả</option>
                            {categories.map(cat => (
                                <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.filterGroup}>
                        <label>Sắp Xếp:</label>
                        <select 
                            className={styles.filterSelect}
                            value={sortOrder}
                            onChange={(e) => {
                                setSortOrder(e.target.value as 'newest' | 'oldest');
                                setPage(1);
                            }}
                        >
                            <option value="newest">Mới Nhất</option>
                            <option value="oldest">Cũ Nhất</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className={styles.state}>Đang tải dữ liệu...</div>
                ) : error ? (
                    <div className={styles.state}>{error}</div>
                ) : recipes.length === 0 ? (
                    <div className={styles.state}>Không có công thức nào.</div>
                ) : (
                    <div className={styles.recipeGrid}>
                        {recipes.map(recipe => (
                            <div key={recipe.id} className={styles.recipeCard}>
                                <div className={styles.recipeThumbnail}>
                                    <img 
                                        src={resolveMediaUrl(recipe.thumbnailUrl)} 
                                        alt={recipe.title} 
                                        onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            target.onerror = null; // prevent infinite loop
                                            target.src = '/RecipeImg.png';
                                        }}
                                    />
                                </div>
                                <div className={styles.recipeCardContent}>
                                    <h3 className={styles.recipeCardTitle}>{recipe.title}</h3>
                                    <p className={styles.recipeCardDescription}>
                                        {recipe.description || 'Không có mô tả'}
                                    </p>
                                    <div className={styles.recipeMetadata}>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-user" />
                                            <span>{recipe.authorUsername}</span>
                                        </div>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-folder" />
                                            <span>{(recipe.categories && recipe.categories.length > 0) ? recipe.categories[0].name : 'Không rõ'}</span>
                                        </div>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-calendar" />
                                            <span>{new Date(recipe.createdAt).toLocaleDateString('vi-VN')}</span>
                                        </div>
                                        <div className={styles.metaItem}>
                                            <i className="fa-solid fa-clock" />
                                            <span>{recipe.cookingTime ? `${recipe.cookingTime} phút` : 'N/A'}</span>
                                        </div>
                                    </div>
                                    <div className={styles.recipeCardActions}>
                                        <button 
                                            className={styles.viewBtn}
                                            onClick={() => handleViewDetail(recipe.id)}
                                        >
                                            <i className="fa-solid fa-eye" /> Xem Chi Tiết
                                        </button>
                                        {recipe.status === 'PENDING' && (
                                            <>
                                                <button 
                                                    className={styles.approveBtn}
                                                    onClick={() => handleApproveFromCard(recipe.id)}
                                                    disabled={actionLoading}
                                                >
                                                    <i className="fa-solid fa-check" /> Duyệt
                                                </button>
                                                <button 
                                                    className={styles.rejectBtn}
                                                    onClick={() => handleRejectFromCard(recipe.id)}
                                                    disabled={actionLoading}
                                                >
                                                    <i className="fa-solid fa-xmark" /> Từ Chối
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {totalPages > 1 && (
                    <div className={styles.pagination}>
                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNumber) => (
                            <button
                                key={pageNumber}
                                className={`${styles.pageButton} ${pageNumber === page ? styles.activePage : ''}`}
                                onClick={() => setPage(pageNumber)}
                            >
                                {pageNumber}
                            </button>
                        ))}
                    </div>
                )}

                {selectedRecipe && (
                    <div className={styles.drawerBackdrop} onClick={() => setSelectedRecipe(null)}>
                        <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
                            {detailLoading ? (
                                <div className={styles.state}>Đang tải chi tiết...</div>
                            ) : (
                                <>
                                    <div className={`${styles.drawerContent} ${detailStyles.pageNoPadding}`}>
                                        <div className={detailStyles.heroBanner} style={{ height: '300px' }}>
                                            <img
                                                src={resolveMediaUrl(selectedRecipe.thumbnailUrl) || (selectedRecipe.images?.[0] ? resolveMediaUrl(selectedRecipe.images[0].imageUrl) : '/RecipeImg.png')}
                                                alt={selectedRecipe.title}
                                                className={detailStyles.heroImage}
                                                onError={(e) => {
                                                    const target = e.target as HTMLImageElement;
                                                    target.style.display = 'none';
                                                }}
                                            />
                                            <div className={detailStyles.heroOverlay} />
                                            <div className={detailStyles.heroContent}>
                                                <h1 className={detailStyles.heroTitle}>
                                                    {selectedRecipe.title}
                                                </h1>
                                                <p className={detailStyles.heroSubtitle}>
                                                    {selectedRecipe.description || 'Không có mô tả.'}
                                                </p>
                                            </div>
                                            <button className={styles.closeButton} onClick={() => setSelectedRecipe(null)}>×</button>
                                        </div>

                                        <div className={layoutStyles.mainContent}>
                                            <div className={layoutStyles.leftColumn}>
                                                {((selectedRecipe.categories ?? []).length || (selectedRecipe.tags ?? []).length) && (
                                                    <section className={layoutStyles.card}>
                                                        {(selectedRecipe.categories ?? []).length > 0 && (
                                                            <div style={{ marginBottom: selectedRecipe.tags?.length ? '1rem' : '0' }}>
                                                                <h3 className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-layer-group" /> Danh mục</h3>
                                                                <div className={layoutStyles.generalInfoPillList}>
                                                                    {(selectedRecipe.categories ?? []).map(c => (
                                                                        <span key={c.id} className={layoutStyles.generalInfoPill}>{c.name}</span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                        {(selectedRecipe.tags ?? []).length > 0 && (
                                                            <div>
                                                                <h3 className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-tags" /> Thẻ tag</h3>
                                                                <div className={layoutStyles.generalInfoPillList}>
                                                                    {(selectedRecipe.tags ?? []).map(t => (
                                                                        <span key={t.id} className={layoutStyles.generalInfoPill}>#{t.name}</span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </section>
                                                )}

                                                {(selectedRecipe.ingredients ?? []).length > 0 && (
                                                    <section className={layoutStyles.card}>
                                                        <h2 className={layoutStyles.cardTitle}>🥘 Nguyên liệu</h2>
                                                        <div className={detailStyles.ingredientsGrid}>
                                                            {(selectedRecipe.ingredients ?? []).map((ing, idx) => (
                                                                <div key={ing.id || idx} className={detailStyles.ingredientItem}>
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <i className="fa-solid fa-utensils" style={{ color: '#f97316', fontSize: '14px' }}></i>
                                                                            <strong>{ing.name}</strong>
                                                                        </div>
                                                                        <span className={layoutStyles.helperText}>
                                                                            {(ing.quantity || '')}{ing.unit ? ` ${ing.unit}` : ''}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </section>
                                                )}

                                                {(selectedRecipe.steps ?? []).length > 0 && (
                                                    <section className={layoutStyles.card}>
                                                        <h2 className={layoutStyles.cardTitle}>📝 Hướng dẫn cách làm</h2>
                                                        <div className={layoutStyles.dynamicList}>
                                                            {(selectedRecipe.steps ?? []).map(step => (
                                                                <div key={step.id} className={detailStyles.stepItem}>
                                                                    <div className={layoutStyles.itemHeader}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                                            <div className={detailStyles.stepNumber}>
                                                                                {step.stepNumber}
                                                                            </div>
                                                                            <div>
                                                                                <strong>{step.title ? step.title : `Bước ${step.stepNumber}`}</strong>
                                                                            </div>
                                                                        </div>
                                                                        {step.estimatedTime ? <span className={layoutStyles.helperText}>{step.estimatedTime} phút</span> : null}
                                                                    </div>
                                                                    {step.description && (
                                                                        <p style={{ margin: '12px 0 0 0', color: '#334155', lineHeight: '1.6' }}>{step.description}</p>
                                                                    )}
                                                                            {(step.images ?? []).length > 0 && (
                                                                        <div className={detailStyles.stepImagesGrid}>
                                                                            {(step.images ?? []).map(si => (
                                                                                <img
                                                                                    key={si.id}
                                                                                    src={resolveMediaUrl(si.imageUrl)}
                                                                                    alt="step"
                                                                                    className={detailStyles.stepImage}
                                                                                />
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </section>
                                                )}
                                            </div>

                                            <div className={layoutStyles.rightColumn}>
                                                <section className={layoutStyles.card}>
                                                    <h2 className={layoutStyles.cardTitle}>📊 Thông tin chung</h2>
                                                    <div className={layoutStyles.generalInfoGrid}>
                                                         <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-user" /> Tác giả</span>
                                                            <span className={layoutStyles.generalInfoValue}>{selectedRecipe.authorUsername || `#${selectedRecipe.authorId}`}</span>
                                                        </div>
                                                        <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-flag" /> Quốc gia</span>
                                                            <span className={layoutStyles.generalInfoValue}>{selectedRecipe.countryName || '—'}</span>
                                                        </div>
                                                        <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-clock" /> Thời gian</span>
                                                            <span className={layoutStyles.generalInfoValue}>{selectedRecipe.cookingTime ?? 0} phút</span>
                                                        </div>
                                                        <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-users" /> Khẩu phần</span>
                                                            <span className={layoutStyles.generalInfoValue}>{selectedRecipe.servingSize ?? 0} khẩu phần</span>
                                                        </div>
                                                        <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-signal" /> Độ khó</span>
                                                            <span className={layoutStyles.generalInfoValue}>{getDifficultyText(selectedRecipe.difficulty)}</span>
                                                        </div>
                                                        <div className={layoutStyles.generalInfoItem}>
                                                            <span className={layoutStyles.generalInfoLabel}><i className="fa-solid fa-bolt" /> Trạng thái</span>
                                                            <span className={layoutStyles.generalInfoValue}>{getStatusText(selectedRecipe.status)}</span>
                                                        </div>
                                                    </div>
                                                </section>

                                                <section className={layoutStyles.card}>
                                                    <h2 className={layoutStyles.cardTitle}>🖼️ Bộ sưu tập</h2>
                                                    {(selectedRecipe.images ?? []).length > 0 && (
                                                        <div style={{ marginBottom: selectedRecipe.videos?.length ? '1rem' : '0' }}>
                                                            <div className={detailStyles.galleryGrid}>
                                                                {(selectedRecipe.images ?? []).map(img => (
                                                                    <img
                                                                        key={img.id}
                                                                        src={resolveMediaUrl(img.imageUrl)}
                                                                        alt="recipe"
                                                                        className={detailStyles.galleryImage}
                                                                    />
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {(selectedRecipe.videos ?? []).length > 0 && (
                                                        <div>
                                                            <div className={detailStyles.videoGrid}>
                                                                {(selectedRecipe.videos ?? []).map(v => (
                                                                    <video key={v.id} controls className={detailStyles.video}>
                                                                        <source src={resolveMediaUrl(v.videoUrl)} />
                                                                    </video>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {!selectedRecipe.images?.length && !selectedRecipe.videos?.length && (
                                                        <div className={layoutStyles.helperText}>Không có hình ảnh hay video.</div>
                                                    )}
                                                </section>
                                            </div>
                                        </div>
                                    </div>

                                    <footer className={styles.drawerActions}>
                                        <div className={styles.actionGroup}>
                                            {selectedRecipe.status === 'PENDING' && (
                                                <>
                                                    <button className={styles.approveBtn} onClick={handleApprove} disabled={actionLoading}>
                                                        <i className="fa-solid fa-check" /> Duyệt
                                                    </button>
                                                    <button className={styles.rejectBtn} onClick={handleReject} disabled={actionLoading}>
                                                        <i className="fa-solid fa-xmark" /> Từ chối
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                        <button className={styles.secondaryBtn} onClick={() => setSelectedRecipe(null)}>
                                            Đóng
                                        </button>
                                    </footer>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    );
};

export default ModeratorRecipes;
