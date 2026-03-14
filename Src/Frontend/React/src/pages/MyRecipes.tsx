import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyRecipesList, submitRecipeForApproval, deleteRecipe, hideRecipe, unhideRecipe } from '../services/recipeService';
import type { RecipeSummary } from '../types/profile.types';
import { resolveMediaUrl } from '../utils/mediaUtils';
import { getDifficultyText } from '../utils/formatUtils';
import styles from '../styles/MyRecipes.module.scss';

const statusFilters = [
    { label: 'Tất cả', value: '' },
    { label: 'Đã duyệt', value: 'APPROVED' },
    { label: 'Chờ duyệt', value: 'PENDING' },
    { label: 'Từ chối', value: 'REJECTED' },
    { label: 'Bản nháp', value: 'DRAFT' },
    { label: 'Đã ẩn', value: 'HIDDEN' }
];

const statusLabel: Record<string, string> = {
    APPROVED: 'Đã duyệt',
    PENDING: 'Chờ duyệt',
    REJECTED: 'Từ chối',
    DRAFT: 'Bản nháp',
    HIDDEN: 'Đã ẩn'
};

const MyRecipes = () => {
    const navigate = useNavigate();
    const [status, setStatus] = useState('');
    const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [hidingId, setHidingId] = useState<number | null>(null);

    const loadRecipes = async () => {
        try {
            setLoading(true);
            setError('');
            const data = await getMyRecipesList({ status: status || undefined, page });
            setRecipes(data.recipes);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            console.error(err);
            setError((err as Error).message || 'Không thể tải danh sách công thức.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number, title: string) => {
        const ok = window.confirm(`Bạn có chắc muốn xóa công thức:\n"${title}"? Hành động này không thể hoàn tác.`);
        if (!ok) return;
        try {
            setDeletingId(id);
            await deleteRecipe(id);
            await loadRecipes();
        } catch (err) {
            console.error(err);
            alert((err as Error).message || 'Không thể xóa công thức.');
        } finally {
            setDeletingId(null);
        }
    };

    useEffect(() => {
        loadRecipes();
    }, [status, page]);

    const handleSubmitRecipe = async (id: number) => {
        try {
            setIsSubmitting(id);
            await submitRecipeForApproval(id);
            await loadRecipes();
        } catch (err) {
            console.error(err);
            alert((err as Error).message || 'Không thể gửi công thức.');
        } finally {
            setIsSubmitting(null);
        }
    };

    const handleToggleHide = async (id: number, isHidden: boolean) => {
        try {
            setHidingId(id);
            if (isHidden) {
                await unhideRecipe(id);
            } else {
                await hideRecipe(id);
            }
            await loadRecipes();
        } catch (err) {
            console.error(err);
            alert((err as Error).message || `Không thể ${isHidden ? 'hiện' : 'ẩn'} công thức.`);
        } finally {
            setHidingId(null);
        }
    };

    const renderRecipes = () => {
        if (loading) return <div className={styles.state}>Đang tải công thức...</div>;
        if (error) return <div className={styles.state}>{error}</div>;
        if (!recipes.length) {
            return (
                <div className={styles.state}>
                    <div className={styles.stateTitle}>Chưa có công thức nào</div>
                    <p>Hãy bắt đầu tạo món ăn đầu tiên của bạn!</p>
                </div>
            );
        }

        return (
            <div className={styles.cardGrid}>
                {recipes.map(recipe => (
                    <article
                        key={recipe.id}
                        className={styles.card}
                        onClick={() => navigate(`/recipes/${recipe.id}`)}
                    >
                        <div className={styles.thumbnail}>
                            <img src={resolveMediaUrl(recipe.thumbnailUrl) || '/RecipeImg.png'} alt={recipe.title} />
                            <span className={`${styles.statusBadge} ${styles[recipe.status?.toLowerCase() || 'draft']}`}>
                                {statusLabel[recipe.status || 'DRAFT']}
                            </span>
                            {recipe.status === 'HIDDEN' && (
                                <div className={styles.hiddenOverlay}>
                                    <span className={styles.hiddenBadge}>🙈 Đã ẩn</span>
                                </div>
                            )}
                        </div>
                        <div className={styles.cardBody}>
                            <h3>{recipe.title}</h3>
                            <p>{recipe.description || 'Chưa có mô tả.'}</p>
                            <div className={styles.meta}>
                                <span><i className="fa-solid fa-flag" /> {recipe.countryName || '—'}</span>
                                <span><i className="fa-solid fa-clock" /> {recipe.cookingTime ?? 0} phút</span>
                                <span><i className="fa-solid fa-users" /> {recipe.servingSize ?? 0} khẩu phần</span>
                                <span><i className="fa-solid fa-signal" /> {getDifficultyText(recipe.difficulty)}</span>
                            </div>
                            <div className={styles.actions}>
                                {recipe.status === 'DRAFT' && (
                                    <button
                                        className={styles.primaryButton}
                                        disabled={isSubmitting === recipe.id}
                                        onClick={(e) => { e.stopPropagation(); handleSubmitRecipe(recipe.id); }}
                                    >
                                        {isSubmitting === recipe.id ? 'Đang gửi...' : 'Gửi duyệt'}
                                    </button>
                                )}
                                {recipe.status === 'APPROVED' && (
                                    <button
                                        className={styles.secondaryButton}
                                        disabled={hidingId === recipe.id}
                                        onClick={(e) => { e.stopPropagation(); handleToggleHide(recipe.id, false); }}
                                        title="Ẩn công thức"
                                    >
                                        {hidingId === recipe.id ? 'Đang xử lý...' : 'Ẩn'}
                                    </button>
                                )}
                                {recipe.status === 'HIDDEN' && (
                                    <button
                                        className={`${styles.secondaryButton} ${styles.warningButton}`}
                                        disabled={hidingId === recipe.id}
                                        onClick={(e) => { e.stopPropagation(); handleToggleHide(recipe.id, true); }}
                                        title="Hiện công thức"
                                    >
                                        {hidingId === recipe.id ? 'Đang xử lý...' : '👁️ Hiện'}
                                    </button>
                                )}
                                {(recipe.status === 'APPROVED' || recipe.status === 'HIDDEN' || recipe.status === 'DRAFT' || recipe.status === 'REJECTED') && (
                                    <button className={styles.editButton} onClick={(e) => { e.stopPropagation(); navigate(`/recipes/${recipe.id}/edit`); }}>Sửa</button>
                                )}
                                {(recipe.status === 'DRAFT' || recipe.status === 'REJECTED' || recipe.status === 'HIDDEN') && (
                                    <button
                                        className={styles.dangerButton}
                                        onClick={(e) => { e.stopPropagation(); handleDelete(recipe.id, recipe.title); }}
                                        disabled={deletingId === recipe.id}
                                    >
                                        {deletingId === recipe.id ? 'Đang xóa...' : '🗑️ Xóa'}
                                    </button>
                                )}
                            </div>
                            {recipe.status === 'PENDING' && (
                                <div className={styles.statusNote}>
                                    Đang chờ duyệt.
                                </div>
                            )}
                            {recipe.status === 'REJECTED' && recipe.rejectionReason && (
                                <div className={`${styles.statusNote} ${styles.rejectedNote}`}>
                                    <strong>Lý do từ chối:</strong> {recipe.rejectionReason}
                                </div>
                            )}
                        </div>
                    </article>
                ))}
            </div>
        );
    };

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div className={styles.titleGroup}>
                    <h1>
                        <i className="fa-solid fa-book-open" style={{ color: '#f97316' }} /> Công thức của tôi
                    </h1>
                    <p>Quản lý các công thức bạn đã tạo.</p>
                </div>
                <div className={styles.tabs}>
                    {statusFilters.map(filter => (
                        <button
                            key={filter.value}
                            className={`${styles.tab} ${status === filter.value ? styles.activeTab : ''}`}
                            onClick={() => { setStatus(filter.value); setPage(1); }}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>
                {renderRecipes()}

                {totalPages > 1 && (
                    <div className={styles.pagination}>
                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(pageNumber => (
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
                {/* Bottom CTA */}
                <div className={styles.bottomCta}>
                    <button className={styles.primaryButton} onClick={() => navigate('/create')}>Hãy thêm công thức</button>
                </div>
        </div>
    );
};

export default MyRecipes;
