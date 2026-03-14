import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { getRecipeById } from '../services/recipeService';
import { getCommentTree, createComment } from '../services/commentService';
import { getRatingSummary, getMyRating, rateRecipe, deleteRating } from '../services/ratingService';
import { analyzeRecipeNutrition } from '../services/geminiService';
import type { RecipeResponse } from '../types/recipe.types';
import type { CommentTree } from '../types/comment.types';
import type { RatingSummary, RatingResponse } from '../types/rating.types';
import type { NutritionAnalysisResponse } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';
import { useToast } from '../hooks/useToast';
import { resolveMediaUrl } from '../utils/mediaUtils';
import { formatDateTime, getDifficultyText, getStatusText } from '../utils/formatUtils';
import styles from '../styles/CreateRecipe.module.scss';
import detailStyles from '../styles/RecipeDetail.module.scss';
import ReportButton from '../components/Report';
import NutritionAnalysisModal from '../components/NutritionAnalysisModal';

const RecipeDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { showError } = useToast();
    const [recipe, setRecipe] = useState<RecipeResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [comments, setComments] = useState<CommentTree[]>([]);
    const [commentsLoading, setCommentsLoading] = useState(false);
    const [commentError, setCommentError] = useState('');
    const [newComment, setNewComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);
    const [replyInputs, setReplyInputs] = useState<Record<number, string>>({});
    const [commentsLimit, setCommentsLimit] = useState(10);
    const [ratingSummary, setRatingSummary] = useState<RatingSummary | null>(null);
    const [myRating, setMyRating] = useState<RatingResponse | null>(null);
    const [ratingError, setRatingError] = useState('');
    const [ratingSubmitting, setRatingSubmitting] = useState(false);
    const [ratingForm, setRatingForm] = useState({ score: 0, review: '' });
    const [starHover, setStarHover] = useState<number | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [showGalleryModal, setShowGalleryModal] = useState(false);
    const [showNutritionModal, setShowNutritionModal] = useState(false);
    const [nutritionData, setNutritionData] = useState<NutritionAnalysisResponse | null>(null);
    const [nutritionLoading, setNutritionLoading] = useState(false);
    const commentInputRef = useRef<HTMLTextAreaElement | null>(null);
    const [collapsedReplies, setCollapsedReplies] = useState<Record<number, boolean>>({});
    const [searchParams] = useSearchParams();
    const [targetCommentId, setTargetCommentId] = useState<number | null>(null);
    useEffect(() => {
        const commentId = searchParams.get('commentId');
        if (commentId) {
            setTargetCommentId(Number(commentId));
        }
    }, [searchParams]);
    useEffect(() => {
        if (targetCommentId && !commentsLoading && comments.length > 0) {
            // Đợi một chút để DOM render xong
            setTimeout(() => {
                const commentElement = document.getElementById(`comment-${targetCommentId}`);
                if (commentElement) {
                    // Mở rộng tất cả các parent comments nếu cần
                    expandParentComments(targetCommentId);

                    // Scroll đến comment
                    commentElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center'
                    });

                    // Thêm highlight effect
                    commentElement.classList.add(styles.highlight);
                    setTimeout(() => {
                        commentElement.classList.remove(styles.highlight);
                    }, 2000);

                    // Clear targetCommentId để không scroll lại
                    setTargetCommentId(null);
                }
            }, 300);
        }
    }, [targetCommentId, commentsLoading, comments]);
    useEffect(() => {
        const fetchDetail = async () => {
            try {
                setLoading(true);
                setError('');
                const data = await getRecipeById(Number(id));
                setRecipe(data);
            } catch (e) {
                setError((e as Error).message || 'Không thể tải chi tiết công thức.');
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchDetail();
    }, [id]);

    const loadComments = useCallback(async () => {
        if (!id) return;
        try {
            setCommentsLoading(true);
            setCommentError('');
            const data = await getCommentTree(Number(id));
            setComments(data);

            // Mặc định thu gọn replies của các comment cha và cả replies của replies
            const initialCollapsed: Record<number, boolean> = {};
            const setInitialCollapsed = (comments: CommentTree[]) => {
                comments.forEach(comment => {
                    // Thu gọn replies của comment cha
                    if (comment.replies && comment.replies.length > 0) {
                        initialCollapsed[comment.id] = true;
                    }
                    // Thu gọn replies của replies (recursive)
                    if (comment.replies) {
                        setInitialCollapsed(comment.replies);
                    }
                });
            };
            setInitialCollapsed(data);
            setCollapsedReplies(initialCollapsed);
        } catch (e) {
            setCommentError((e as Error).message || 'Không thể tải bình luận.');
        } finally {
            setCommentsLoading(false);
        }
    }, [id]);

    const loadRatingSummary = useCallback(async () => {
        if (!id) return;
        try {
            const data = await getRatingSummary(Number(id));
            setRatingSummary(data);
        } catch (e) {
            setRatingError((e as Error).message || 'Không thể tải thống kê đánh giá.');
        }
    }, [id]);

    const loadMyRating = useCallback(async () => {
        if (!id || !isAuthenticated) return;
        try {
            const data = await getMyRating(Number(id));
            setMyRating(data);
            setRatingForm({
                score: data?.score ?? 0,
                review: data?.review ?? ''
            });
        } catch (e) {
            setRatingError((e as Error).message || 'Không thể tải đánh giá của bạn.');
        }
    }, [id, isAuthenticated]);

    useEffect(() => {
        loadComments();
    }, [loadComments]);

    useEffect(() => {
        loadRatingSummary();
    }, [loadRatingSummary]);

    useEffect(() => {
        loadMyRating();
    }, [loadMyRating]);

    useEffect(() => {
        // Scroll to comment if hash is present
        if (window.location.hash && !commentsLoading) {
            const elementId = window.location.hash.substring(1);
            const element = document.getElementById(elementId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                // Optional: Add a highlight effect
                element.classList.add(detailStyles.highlight);
                setTimeout(() => element.classList.remove(detailStyles.highlight), 2000);
            }
        }
    }, [commentsLoading]); // Run when comments are loaded

    const commentCount = useMemo(() => {
        const countNodes = (nodes: CommentTree[]): number => nodes.reduce((acc, node) => acc + 1 + (node.replies ? countNodes(node.replies) : 0), 0);
        return countNodes(comments);
    }, [comments]);

    const handleSubmitComment = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!newComment.trim() || !id) return;
        try {
            setSubmittingComment(true);
            setCommentError('');
            const newCommentData = await createComment({
                recipeId: Number(id),
                content: newComment.trim(),
                parentId: undefined // Luôn là comment chính
            });

            // Thêm comment mới vào đầu danh sách thay vì load lại
            setComments(prev => [{
                ...newCommentData,
                replies: [] // Comment mới chưa có replies
            }, ...prev]);
            setNewComment('');

            // Không cần cập nhật collapsed state vì comment mới chưa có replies
        } catch (e) {
            setCommentError((e as Error).message || 'Không thể gửi bình luận.');
        } finally {
            setSubmittingComment(false);
        }
    };
    // Hàm để mở rộng các parent comments
    const expandParentComments = (commentId: number) => {
        const findAndExpandParent = (nodes: CommentTree[], targetId: number): boolean => {
            for (const node of nodes) {
                if (node.id === targetId) {
                    return true;
                }
                if (node.replies && node.replies.length > 0) {
                    if (findAndExpandParent(node.replies, targetId)) {
                        // Mở rộng comment này vì nó chứa target comment
                        setCollapsedReplies(prev => ({
                            ...prev,
                            [node.id]: false
                        }));
                        return true;
                    }
                }
            }
            return false;
        };

        findAndExpandParent(comments, commentId);
    };
    const handleStartReply = (comment: CommentTree) => {
        // Mở reply input cho comment này
        setReplyInputs(prev => ({
            ...prev,
            [comment.id]: ''
        }));
    };

    const handleCancelReply = (commentId: number) => {
        // Đóng reply input
        setReplyInputs(prev => {
            const newInputs = { ...prev };
            delete newInputs[commentId];
            return newInputs;
        });
    };

    const handleReplyInputChange = (commentId: number, value: string) => {
        setReplyInputs(prev => ({
            ...prev,
            [commentId]: value
        }));
    };

    const handleReplySubmit = async (commentId: number, event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const replyContent = replyInputs[commentId];
        if (!replyContent?.trim() || !id) return;

        try {
            setSubmittingComment(true);
            setCommentError('');
            const newReplyData = await createComment({
                recipeId: Number(id),
                content: replyContent.trim(),
                parentId: commentId
            });

            // Thêm reply vào comment cha thay vì load lại
            setComments(prev => {
                const addReplyToComment = (comments: CommentTree[]): CommentTree[] => {
                    return comments.map(comment => {
                        if (comment.id === commentId) {
                            // Thêm reply vào comment cha
                            const updatedComment = { ...comment };
                            if (!updatedComment.replies) {
                                updatedComment.replies = [];
                            }
                            updatedComment.replies = [{
                                ...newReplyData,
                                replies: [] // Reply mới chưa có replies
                            }, ...updatedComment.replies];
                            return updatedComment;
                        } else if (comment.replies) {
                            // Đệ quy tìm trong replies
                            comment.replies = addReplyToComment(comment.replies);
                        }
                        return comment;
                    });
                };
                return addReplyToComment(prev);
            });

            // Clear reply input
            handleCancelReply(commentId);
        } catch (e) {
            setCommentError((e as Error).message || 'Không thể gửi bình luận.');
        } finally {
            setSubmittingComment(false);
        }
    };

    const getDisplayName = (comment: CommentTree) => comment.username || `#${comment.userId}`;

    const toggleRepliesVisibility = (commentId: number) => {
        setCollapsedReplies(prev => ({
            ...prev,
            [commentId]: !prev[commentId]
        }));
    };

    const loadMoreComments = () => {
        setCommentsLimit(prev => prev + 10);
    };

    const handleRatingSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!id || !ratingForm.score) {
            setRatingError('Vui lòng chọn số sao để đánh giá.');
            return;
        }
        try {
            setRatingSubmitting(true);
            setRatingError('');
            await rateRecipe({
                recipeId: Number(id),
                score: ratingForm.score,
                review: ratingForm.review.trim() || undefined
            });
            await Promise.all([loadRatingSummary(), loadMyRating()]);
        } catch (e) {
            setRatingError((e as Error).message || 'Không thể gửi đánh giá.');
        } finally {
            setRatingSubmitting(false);
        }
    };

    const handleDeleteRating = async () => {
        if (!id) return;
        try {
            setRatingSubmitting(true);
            await deleteRating(Number(id));
            setMyRating(null);
            setRatingForm({ score: 0, review: '' });
            await loadRatingSummary();
        } catch (e) {
            setRatingError((e as Error).message || 'Không thể xóa đánh giá.');
        } finally {
            setRatingSubmitting(false);
        }
    };


    const currentScore = starHover ?? ratingForm.score;

    const handleImageClick = (imageUrl: string) => {
        setSelectedImage(imageUrl);
    };

    const handleCloseModal = () => {
        setSelectedImage(null);
    };

    const handleShowAllImages = () => {
        setShowGalleryModal(true);
    };

    const handleCloseGalleryModal = () => {
        setShowGalleryModal(false);
    };

    const handleAnalyzeNutrition = async () => {
        if (!id) return;

        try {
            setNutritionLoading(true);
            setShowNutritionModal(true);

            // Clean ID to ensure consistent key
            const cleanId = String(id).trim();
            const cacheKey = `nutrition_analysis_${cleanId}`;

            try {
                // Check localStorage cache first
                const cachedItem = localStorage.getItem(cacheKey);

                if (cachedItem) {
                    const { data: parsedData, timestamp } = JSON.parse(cachedItem);

                    // Check if cache is expired (24 hours = 86400000 ms)
                    const isExpired = Date.now() - timestamp > 86400000;

                    // Basic validation to ensure cache isn't corrupted and not expired
                    if (!isExpired && parsedData && (parsedData.calories !== undefined || parsedData.ingredientBreakdown)) {
                        setNutritionData(parsedData);
                        setNutritionLoading(false);
                        return; // EXIT FUNCTION - NO API CALL
                    } else {
                        // Remove if expired or corrupted
                        localStorage.removeItem(cacheKey);
                    }
                }
            } catch (storageError) {
                // Ignore storage errors
            }

            const data = await analyzeRecipeNutrition(Number(cleanId));

            // Save to localStorage with safety check and timestamp
            if (data) {
                try {
                    const cachePayload = {
                        data: data,
                        timestamp: Date.now()
                    };
                    localStorage.setItem(cacheKey, JSON.stringify(cachePayload));
                } catch (writeError) {
                    // Ignore write error
                }
            }

            setNutritionData(data);
        } catch (error: any) {

            // Hiển thị lỗi cụ thể cho user
            const errorMessage = error.response?.data?.message || 'Không thể phân tích dinh dưỡng';
            showError(`Lỗi: ${errorMessage}`);

            setNutritionData(null);
            setShowNutritionModal(false); // Đóng modal khi lỗi
        } finally {
            setNutritionLoading(false);
        }
    };

    const handleCloseNutritionModal = () => {
        setShowNutritionModal(false);
        setNutritionData(null);
    };

    const handleReAnalyzeNutrition = () => {
        if (!id) return;
        const cleanId = String(id).trim();
        const cacheKey = `nutrition_analysis_${cleanId}`;
        localStorage.removeItem(cacheKey);
        handleAnalyzeNutrition();
    };

    const renderCommentItem = (comment: CommentTree, depth: number = 0): React.ReactElement => {
        // Hàm đếm tất cả replies ở mọi level
        const countAllReplies = (node: CommentTree): number => {
            if (!node.replies || node.replies.length === 0) return 0;
            return node.replies.reduce((total, reply) => {
                return total + 1 + countAllReplies(reply);
            }, 0);
        };

        const repliesCount = comment.replies?.length ?? 0;
        const totalRepliesCount = countAllReplies(comment);
        const hasReplies = repliesCount > 0;
        // Chỉ thu gọn replies của comment cha (level 0), không thu gọn replies của replies
        const isCollapsed = !!collapsedReplies[comment.id];
        // Chỉ hiển thị toggle khi có replies
        const shouldShowToggle = hasReplies;
        // Tất cả replies đều ngang hàng, không nested
        const isNested = false;

        return (
            <div
                key={comment.id}
                id={`comment-${comment.id}`}
                className={`${styles.commentItem} ${isNested ? styles.commentItemNested : ''}`}
                data-depth={depth}
            >
                <div className={styles.commentItemHeader}>
                    <div className={styles.commentIdentity}>
                        <div className={styles.commentAvatar}>
                            {comment.avatarUrl ? (
                                <img src={resolveMediaUrl(comment.avatarUrl)} alt={comment.username || 'avatar'} />
                            ) : (
                                <span>{comment.username?.[0]?.toUpperCase() || '👤'}</span>
                            )}
                        </div>
                        <div>
                            <div className={styles.commentAuthor}>{getDisplayName(comment)}</div>
                            <div className={styles.commentTime}>{formatDateTime(comment.createdAt)}</div>
                        </div>
                    </div>
                    <div className={styles.commentItemActions}>
                        {isAuthenticated ? (
                            <button
                                type="button"
                                className={styles.commentReplyButton}
                                onClick={() => handleStartReply(comment)}
                            >
                                <i className="fa-regular fa-comment-dots"></i>
                                Trả lời
                            </button>
                        ) : null}
                        <div className={detailStyles.reportButtonInline}>
                            <ReportButton entityType="Comment" entityId={comment.id} showIconOnly={true} />
                        </div>
                    </div>
                </div>
                <p className={styles.commentContent}>{comment.content}</p>

                {/* Reply input */}
                {isAuthenticated && replyInputs[comment.id] !== undefined && (
                    <form className={styles.replyForm} onSubmit={(e) => handleReplySubmit(comment.id, e)}>
                        <textarea
                            className={`${styles.textarea} ${styles.replyTextarea}`}
                            placeholder="Viết câu trả lời..."
                            value={replyInputs[comment.id]}
                            onChange={(e) => handleReplyInputChange(comment.id, e.target.value)}
                            disabled={submittingComment}
                        />
                        <div className={styles.replyActions}>
                            <button
                                type="button"
                                className={`${styles.button} ${styles.secondaryButton} ${styles.replyButton} ${styles.replyCancelButton}`}
                                onClick={() => handleCancelReply(comment.id)}
                                disabled={submittingComment}
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                className={`${styles.button} ${styles.replyButton} ${styles.replySubmitButton}`}
                                disabled={!replyInputs[comment.id].trim() || submittingComment}
                            >
                                {submittingComment ? 'Đang gửi...' : 'Trả lời'}
                            </button>
                        </div>
                    </form>
                )}

                {shouldShowToggle && (
                    <div className={styles.commentReplyToggleRow}>
                        <button
                            type="button"
                            className={styles.commentToggleBtn}
                            onClick={() => toggleRepliesVisibility(comment.id)}
                        >
                            {isCollapsed
                                ? `Mở ${totalRepliesCount} trả lời`
                                : `Thu gọn ${totalRepliesCount} trả lời`}
                            <i className={`fa-solid ${isCollapsed ? 'fa-chevron-down' : 'fa-chevron-up'}`}></i>
                        </button>
                    </div>
                )}
                {hasReplies && !isCollapsed ? (
                    <div className={styles.commentThread}>
                        {comment.replies!.map((child) => {
                            // Tất cả replies đều ngang hàng, không nested
                            const nextDepth = depth === 0 ? 1 : depth;
                            return renderCommentItem(child, nextDepth);
                        })}
                    </div>
                ) : null}
            </div>
        );
    };

    if (loading) return <div className={styles.page}><div>Đang tải chi tiết...</div></div>;
    if (error) return <div className={styles.page}><div>{error}</div></div>;
    if (!recipe) return null;

    return (
        <div className={`${styles.page} ${detailStyles.pageNoPadding}`}>
            {/* Hero banner */}
            <div className={detailStyles.heroBanner}>
                <img
                    src={resolveMediaUrl(recipe.thumbnailUrl) || (recipe.images?.[0] ? resolveMediaUrl(recipe.images[0].imageUrl) : '/RecipeImg.png')}
                    alt={recipe.title}
                    className={detailStyles.heroImage}
                    onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                    }}
                />
                <div className={detailStyles.heroOverlay} />
                {/* Report button inside hero banner */}
                <div className={detailStyles.reportButtonTopRight}>
                    <ReportButton entityType="Recipe" entityId={recipe.id} />
                </div>
                <div className={detailStyles.heroContent}>
                    <h1 className={detailStyles.heroTitle}>
                        {recipe.title}
                    </h1>
                    <p className={detailStyles.heroSubtitle}>
                        {recipe.description || 'Không có mô tả.'}
                    </p>
                </div>
            </div>


            {/* Report button and nutrition analysis outside hero banner */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1rem 0' }}>
                <button
                    type="button"
                    className={`${styles.button} ${styles.primaryButton}`}
                    onClick={handleAnalyzeNutrition}
                    disabled={nutritionLoading}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #f97316 , #ec4899)',
                        color: 'white',
                        fontWeight: '600',
                        cursor: nutritionLoading ? 'not-allowed' : 'pointer',
                        opacity: nutritionLoading ? 0.7 : 1
                    }}
                >
                    <i className="fa-solid fa-heart-pulse"></i>
                    {nutritionLoading ? 'Đang phân tích...' : 'Phân tích theo AI'}
                </button>

            </div>

            {/* Main detail layout */}
            <div className={styles.mainContent}>
                {/* Left column: overview, ingredients, steps */}
                <div className={styles.leftColumn}>
                    {(recipe.categories?.length || recipe.tags?.length) ? (
                        <section className={`${styles.card} ${styles.generalInfoCard}`}>
                            {recipe.categories?.length ? (
                                <div style={{ marginBottom: recipe.tags?.length ? '16px' : '0' }}>
                                    <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '12px', color: '#475569' }}>
                                        <i className="fa-solid fa-layer-group" /> Danh mục
                                    </h3>
                                    <div className={styles.generalInfoPillList}>
                                        {recipe.categories.map(c => (
                                            <span key={c.id} className={styles.generalInfoPill}>{c.name}</span>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                            {recipe.tags?.length ? (
                                <div>
                                    <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '12px', color: '#475569' }}>
                                        <i className="fa-solid fa-tags" /> Thẻ tag
                                    </h3>
                                    <div className={styles.generalInfoPillList}>
                                        {recipe.tags.map(t => (
                                            <span key={t.id} className={styles.generalInfoPill}>#{t.name}</span>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </section>
                    ) : (
                        <section className={`${styles.card} ${styles.generalInfoCard}`}>
                            <div className={styles.helperText}>Không có danh mục hay thẻ tag.</div>
                        </section>
                    )}

                    {recipe.ingredients?.length ? (
                        <section className={`${styles.card} ${styles.generalInfoCard}`}>
                            <h2 className={styles.cardTitle}>🥘 Nguyên liệu</h2>
                            <div className={detailStyles.ingredientsGrid}>
                                {recipe.ingredients.map(ing => (
                                    <div key={ing.id} className={detailStyles.ingredientItem}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <i className="fa-solid fa-utensils" style={{ color: '#f97316', fontSize: '14px' }}></i>
                                                <strong>{ing.name}</strong>
                                            </div>
                                            <span className={styles.helperText}>
                                                {(ing.quantity || '')}{ing.unit ? ` ${ing.unit}` : ''}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {recipe.steps?.length ? (
                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>📝 Hướng dẫn cách làm</h2>
                            <div className={styles.dynamicList}>
                                {recipe.steps.map(step => (
                                    <div key={step.id} className={detailStyles.stepItem}>
                                        <div className={styles.itemHeader}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                                                <div className={detailStyles.stepNumber}>
                                                    {step.stepNumber}
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#0f172a' }}>
                                                        {step.title ? step.title : `Bước ${step.stepNumber}`}
                                                    </h3>
                                                </div>
                                            </div>
                                            {step.estimatedTime ? <span className={styles.helperText}>{step.estimatedTime} phút</span> : null}
                                        </div>
                                        {step.description && (
                                            <div style={{ marginTop: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px', borderLeft: '3px solid #ff6b35' }}>
                                                <p style={{ margin: 0, color: '#475569', lineHeight: '1.6', fontSize: '0.95rem' }}>{step.description}</p>
                                            </div>
                                        )}
                                        {step.images?.length ? (
                                            <div className={detailStyles.stepImagesGrid}>
                                                {step.images.map(si => (
                                                    <img
                                                        key={si.id}
                                                        src={resolveMediaUrl(si.imageUrl)}
                                                        alt="step"
                                                        className={detailStyles.stepImage}
                                                        onClick={() => handleImageClick(resolveMediaUrl(si.imageUrl))}
                                                    />
                                                ))}
                                            </div>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {/* Comments section - moved to left column */}
                    <section className={`${styles.card} ${styles.commentSection}`} style={{ marginTop: '1rem' }}>
                        <div className={styles.commentsHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>💬 Bình luận</h2>
                                <span className={styles.helperText}>{commentCount} bình luận</span>
                            </div>
                        </div>

                        {commentError && <div className={`${styles.statusMessage} ${styles.error}`}>{commentError}</div>}

                        {isAuthenticated ? (
                            <form className={styles.commentForm} onSubmit={handleSubmitComment}>
                                <textarea
                                    className={`${styles.textarea} ${styles.commentTextarea}`}
                                    placeholder="Viết cảm nghĩ của bạn về công thức này..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    ref={commentInputRef}
                                    maxLength={2000}
                                />
                                <div className={styles.commentActions}>
                                    <span className={styles.helperText}>{newComment.length}/2000</span>
                                    <button
                                        type="submit"
                                        className={styles.commentToggleBtn}
                                        disabled={!newComment.trim() || submittingComment}
                                    >
                                        {submittingComment ? 'Đang gửi...' : 'Gửi bình luận'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className={styles.commentLoginPrompt}>
                                <span>Vui lòng đăng nhập để bình luận.</span>
                                <button type="button" className={styles.secondaryButton} onClick={() => navigate('/login')}>
                                    Đăng nhập
                                </button>
                            </div>
                        )}

                        {commentsLoading ? (
                            <div className={styles.helperText}>Đang tải bình luận...</div>
                        ) : comments.length ? (
                            <>
                                <div className={styles.commentList}>
                                    {comments.slice(0, commentsLimit).map(comment => renderCommentItem(comment, 0))}
                                </div>
                                {comments.length > commentsLimit && (
                                    <div style={{ textAlign: 'center', marginTop: '16px' }}>
                                        <button
                                            type="button"
                                            className={styles.commentToggleBtn}
                                            onClick={loadMoreComments}
                                        >
                                            Xem thêm {comments.length - commentsLimit} bình luận
                                            <i className="fa-solid fa-chevron-down"></i>
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className={styles.helperText}>Chưa có bình luận nào.</div>
                        )}
                    </section>
                </div>

                {/* Right column: gallery, videos */}
                <div className={styles.rightColumn}>
                    <section className={`${styles.card} ${styles.generalInfoCard}`}>
                        <h2 className={styles.cardTitle}>📊 Thông tin chung</h2>
                        <div className={styles.generalInfoGrid}>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-user" /> Tác giả</span>
                                <span className={styles.generalInfoValue}>{recipe.authorName || `#${recipe.authorId}`}</span>
                            </div>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-flag" /> Quốc gia</span>
                                <span className={styles.generalInfoValue}>{recipe.countryName || '—'}</span>
                            </div>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-clock" /> Thời gian</span>
                                <span className={styles.generalInfoValue}>{recipe.cookingTime ?? 0} phút</span>
                            </div>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-users" /> Khẩu phần</span>
                                <span className={styles.generalInfoValue}>{recipe.servingSize ?? 0} khẩu phần</span>
                            </div>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-signal" /> Độ khó</span>
                                <span className={styles.generalInfoValue}>{getDifficultyText(recipe.difficulty)}</span>
                            </div>
                            <div className={styles.generalInfoItem}>
                                <span className={styles.generalInfoLabel}><i className="fa-solid fa-bolt" /> Trạng thái</span>
                                <span className={styles.generalInfoValue}>{getStatusText(recipe.status)}</span>
                            </div>
                        </div>
                    </section>

                    <section className={`${styles.card} ${styles.generalInfoCard}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h2 className={styles.cardTitle} style={{ margin: 0 }}>🖼️ Bộ sưu tập ảnh & Video</h2>
                            {recipe.images && recipe.images.length > 4 && (
                                <button
                                    type="button"
                                    className={styles.secondaryButton}
                                    onClick={handleShowAllImages}
                                    style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                                >
                                    Xem thêm {recipe.images.length - 4} ảnh
                                </button>
                            )}
                        </div>

                        {/* Images section */}
                        {recipe.images?.length ? (
                            <div style={{ marginBottom: recipe.videos?.length ? '24px' : '0' }}>
                                <div className={detailStyles.galleryGrid} style={{ width: '100%' }}>
                                    {recipe.images.slice(0, 4).map(img => (
                                        <img
                                            key={img.id}
                                            src={resolveMediaUrl(img.imageUrl)}
                                            alt="recipe"
                                            className={detailStyles.galleryImage}
                                            onClick={() => handleImageClick(resolveMediaUrl(img.imageUrl))}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {/* Videos section */}
                        {recipe.videos?.length ? (
                            <div>
                                <div className={detailStyles.videoGrid}>
                                    {recipe.videos.map(v => (
                                        <video key={v.id} controls className={detailStyles.video}>
                                            <source src={resolveMediaUrl(v.videoUrl)} />
                                        </video>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {/* No media message */}
                        {!recipe.images?.length && !recipe.videos?.length ? (
                            <div className={styles.helperText}>Không có hình ảnh hay video.</div>
                        ) : null}
                    </section>

                    {/* Rating section - moved to right column */}
                    <section className={`${styles.card} ${styles.ratingSection}`} style={{ marginTop: '1rem' }}>
                        <div className={styles.ratingHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>⭐ Đánh giá công thức</h2>
                                <p className={styles.helperText}>Chia sẻ số sao và cảm nhận của bạn.</p>
                            </div>
                            <div className={styles.ratingAverageBlock}>
                                <span className={styles.ratingAverageValue}>{ratingSummary?.averageScore?.toFixed(1) ?? '—'}</span>
                                <span className={styles.helperText}>{ratingSummary?.totalRatings ?? 0} lượt đánh giá</span>
                            </div>
                        </div>

                        {ratingError && <div className={`${styles.statusMessage} ${styles.error}`}>{ratingError}</div>}

                        {isAuthenticated ? (
                            <form className={styles.ratingForm} onSubmit={handleRatingSubmit}>
                                <div className={styles.starPicker} style={{
                                    justifyContent: 'center',
                                    textAlign: 'center'
                                }}>
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            key={star}
                                            type="button"
                                            className={`${styles.starButton} ${currentScore >= star ? styles.starActive : ''}`}
                                            onClick={() => setRatingForm(prev => ({ ...prev, score: star }))}
                                            onMouseEnter={() => setStarHover(star)}
                                            onMouseLeave={() => setStarHover(null)}
                                        >
                                            <i className={`fa-star ${currentScore >= star ? 'fa-solid' : 'fa-regular'}`}></i>
                                        </button>
                                    ))}
                                    <div style={{ width: '100%', marginTop: '0.5rem' }}>
                                        <span className={styles.helperText}>{ratingForm.score ? `${ratingForm.score}/5` : 'Chọn số sao'}</span>
                                    </div>
                                </div>
                                <textarea
                                    className={`${styles.textarea} ${styles.ratingTextarea}`}
                                    placeholder="Viết cảm nhận (không bắt buộc)"
                                    value={ratingForm.review}
                                    onChange={(e) => setRatingForm(prev => ({ ...prev, review: e.target.value }))}
                                    maxLength={500}
                                />
                                <div className={styles.ratingActions}>
                                    {myRating ? (
                                        <span className={styles.helperText}>Bạn đã đánh giá {myRating.score} ★</span>
                                    ) : (
                                        <span className={styles.helperText}>Hãy là người đầu tiên đánh giá!</span>
                                    )}
                                    <div className={styles.ratingButtons}>
                                        {myRating ? (
                                            <button
                                                type="button"
                                                className={styles.secondaryButton}
                                                onClick={handleDeleteRating}
                                                disabled={ratingSubmitting}
                                            >
                                                Xóa đánh giá
                                            </button>
                                        ) : null}
                                        <button
                                            type="submit"
                                            className={styles.commentToggleBtn}
                                            disabled={ratingSubmitting || !ratingForm.score}
                                        >
                                            {ratingSubmitting ? 'Đang gửi...' : myRating ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        ) : (
                            <div className={styles.ratingLoginPrompt}>
                                <span>Đăng nhập để đánh giá công thức.</span>
                                <button type="button" className={styles.secondaryButton} onClick={() => navigate('/login')}>
                                    Đăng nhập
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {/* Image Modal */}
            {selectedImage && (
                <div>
                    <style>{`
                            body {
                                overflow: hidden;
                                margin: 0;
                                padding: 0;
                            }
                            * {
                                scrollbar-width: none;
                                -ms-overflow-style: none;
                            }
                            *::-webkit-scrollbar {
                                display: none;
                            }
                        `}</style>
                    <div className={detailStyles.modalOverlay} onClick={handleCloseModal}>
                        <div className={detailStyles.modalContent} onClick={(e) => e.stopPropagation()}>
                            <img
                                src={selectedImage}
                                alt="Enlarged recipe image"
                                className={detailStyles.modalImage}
                            />
                            <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                marginTop: '1rem'
                            }}>
                                <button className={detailStyles.modalCloseButton} onClick={handleCloseModal}>
                                    <i className="fa-solid fa-times"></i>
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Gallery Modal */}
            {showGalleryModal && recipe.images && (
                <div>
                    <style>{`
                            body {
                                overflow: hidden;
                                margin: 0;
                                padding: 0;
                            }
                            * {
                                scrollbar-width: none;
                                -ms-overflow-style: none;
                            }
                            *::-webkit-scrollbar {
                                display: none;
                            }
                        `}</style>
                    <div className={detailStyles.modalOverlay} onClick={handleCloseGalleryModal}>
                        <div className={detailStyles.modalContent} style={{ maxWidth: '95vw', maxHeight: '95vh' }} onClick={(e) => e.stopPropagation()}>
                            <h3 style={{ margin: '0 0 1rem 0', textAlign: 'center', color: '#ffffff' }}>
                                Tất cả hình ảnh ({recipe.images.length})
                            </h3>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(4, 1fr)',
                                gridTemplateRows: 'repeat(4, 1fr)',
                                gap: '16px',
                                maxHeight: '70vh',
                                overflow: 'auto',
                                padding: '8px'
                            }}>
                                {recipe.images.map(img => (
                                    <img
                                        key={img.id}
                                        src={resolveMediaUrl(img.imageUrl)}
                                        alt="recipe"
                                        style={{
                                            width: '100%',
                                            height: '150px',
                                            objectFit: 'cover',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            transition: 'transform 0.2s ease'
                                        }}
                                        onClick={() => {
                                            setShowGalleryModal(false);
                                            setSelectedImage(resolveMediaUrl(img.imageUrl));
                                        }}
                                    />
                                ))}
                            </div>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                marginTop: '1rem'
                            }}>
                                <button className={detailStyles.modalCloseButton} onClick={handleCloseGalleryModal}>
                                    <i className="fa-solid fa-times"></i>
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Action buttons at bottom */}
            <div className={detailStyles.actionButtons}>
                {isAuthenticated && recipe && (apiClient.decodeTokenRole() === 2 || apiClient.decodeTokenRole() === 3) && (
                    <button
                        type="button"
                        className={detailStyles.editButton}
                        onClick={() => navigate(`/recipes/${recipe.id}/edit`)}
                    >
                        <i className="fa-solid fa-pen"></i> Sửa
                    </button>
                )}
                <button
                    type="button"
                    className={`${styles.secondaryButton} ${detailStyles.backButton}`}
                    onClick={() => navigate(-1)}
                >
                    ← Quay lại
                </button>
            </div>
            <NutritionAnalysisModal
                isOpen={showNutritionModal}
                onClose={handleCloseNutritionModal}
                data={nutritionData}
                loading={nutritionLoading}
                onReAnalyze={handleReAnalyzeNutrition}
            />

        </div>
    );
}
export default RecipeDetail; 
