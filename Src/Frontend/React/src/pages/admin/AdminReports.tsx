// src/pages/admin/AdminReports.tsx
import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { apiClient } from '../../services/apiClient';
import styles from '../../styles/admin/AdminReports.module.scss';

interface Recipe {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  authorName?: string;
  authorUsername?: string;
  cookingTime?: number | null;
  servingSize?: number | null;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | null;
  createdAt: string;

  favoriteCount?: number;     // ĐÃ THÊM
  commentsCount?: number;     // ĐÃ THÊM

  ingredients?: Array<{
    id?: number;
    name: string;
    quantity: string;
    unit?: string;
  }>;

  steps?: Array<{
    id?: number;
    stepNumber: number;
    title?: string;
    description: string;
    estimatedTime?: number | null;
    images?: Array<{
      id?: number;
      imageUrl: string;
      caption?: string | null;
      displayOrder?: number;
    }>;
  }>;

  images?: Array<{
    id?: number;
    imageUrl: string;
    isCover?: boolean;
    displayOrder?: number;
  }>;

  videos?: Array<{
    id?: number;
    videoUrl: string;
    description?: string | null;
  }>;
}
interface Report {
  id: number;
  targetId: number;
  targetName: string;
  authorUsername?: string;
  reporterUsername: string;
  reason: string;
  status: 'PENDING' | 'RESOLVED' | 'REJECTED' | 'REVIEWING';
  handledAt?: string;
  handledByUsername?: string;
  adminReason?: string;
  createdAt?: string;
  targetType: 'RECIPE' | 'USER' | 'COMMENT'; // THÊM DÒNG NÀY
  descriptionTemp?: string;
}

interface GroupedReport {
  targetType: 'RECIPE' | 'USER' | 'COMMENT';   // ← THÊM DÒNG NÀY
  targetId: number;
  targetName: string;
  authorUsername: string;
  reportCount: number;
  lastReportedAt: string;
  status: 'PENDING' | 'REVIEWING';
}

interface PaginationData {
  data: Report[];
  total: number;
  page: number;
  pageSize: number;
}

const DIFFICULTY_MAP: Record<string, string> = {
  EASY: 'Dễ',
  MEDIUM: 'Trung bình',
  HARD: 'Khó'
};

const STATUS_MAP: Record<string, { text: string; color: string }> = {
  PENDING: { text: 'Chờ xử lý', color: 'warning' },
  REVIEWING: { text: 'Đang xử lý', color: 'info' },
  RESOLVED: { text: 'Đã ẩn', color: 'error' },
  REJECTED: { text: 'Bỏ qua', color: 'success' }
};

export default function AdminReports() {
  // State management
  const [currentTab, setCurrentTab] = useState<'pending' | 'history'>('pending');
  const [groupedReports, setGroupedReports] = useState<GroupedReport[]>([]);
  const [historyReports, setHistoryReports] = useState<Report[]>([]);
  const [totalHistory, setTotalHistory] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [loading, setLoading] = useState(false);
  // Thêm ngay dưới historyDetail
  const [historyTargetInfo, setHistoryTargetInfo] = useState<{
    targetType: 'RECIPE' | 'USER' | 'COMMENT';
    targetName: string;
    authorUsername: string;
    descriptionTemp?: string;
  } | null>(null);
  // Modal states
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [selectedReports, setSelectedReports] = useState<Report[]>([]);
  const [historyDetail, setHistoryDetail] = useState<{
    recipe: Recipe | null;
    reports: Report[];
  } | null>(null);

const [currentRecipeId, setCurrentRecipeId] = useState<number | null>(null);
const [currentRecipeTitle, setCurrentRecipeTitle] = useState<string>('');


  // Action modal states
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [reasonAction, setReasonAction] = useState<'violate' | 'reject' | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [processing, setProcessing] = useState(false);

  const pageSize = 10;

  // ==================== HELPER FUNCTIONS ====================

  // SỬA LẠI HẾT 2 HÀM NÀY
  const getImageUrl = (path?: string, size: number = 70): string => {
    if (!path) return `https://via.placeholder.com/${size}`;
    if (path.startsWith('http')) return path;

    // Nếu path đã có /uploads rồi → dùng luôn
    if (path.startsWith('/uploads/')) {
      return `https://localhost:7060${path}`;
    }

    // Các trường hợp cũ (nếu có)
    if (path.startsWith('/images/')) {
      return `https://localhost:7060${path}`;
    }

    // Dự phòng
    return `https://localhost:7060${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const getStepImageUrl = (path?: string): string => {
    if (!path) return '';
    if (path.startsWith('http')) return path;

    // Step image cũng lưu trong /uploads/recipes/{id}/steps/...
    if (path.startsWith('/uploads/')) {
      return `https://localhost:7060${path}`;
    }

    return `https://localhost:7060${path.startsWith('/') ? '' : '/'}${path}`;
  };
 const formatDate = (dateStr?: string): string => {
  if (!dateStr) return 'Không rõ';

  try {
    // Bước 1: Parse chuỗi ISO từ backend (UTC + Z)
    const utcDate = new Date(dateStr);

    // Nếu không hợp lệ → trả về "Không rõ"
    if (isNaN(utcDate.getTime())) return 'Không rõ';

    // Bước 2: CHUYỂN SANG GIỜ VIỆT NAM (+7) = ĐÚNG GIỜ THẬT TRONG DB CỦA BẠN!
    const vietnamTime = new Date(utcDate.getTime() + 7 * 60 * 60 * 1000);

    // Bước 3: Tính khoảng cách với giờ hiện tại (cũng dùng giờ VN)
    const now = new Date();
    const diffMs = now.getTime() - vietnamTime.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    // Bước 4: Hiển thị đẹp như cũ
    if (diffDays > 7) {
      // Quá 7 ngày → hiện ngày tháng giờ phút
      return vietnamTime.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    if (diffDays > 0) return `${diffDays} ngày trước`;
    if (diffHours > 0) return `${diffHours} giờ trước`;
    if (diffMinutes > 0) return `${diffMinutes} phút trước`;
    if (diffSeconds > 10) return `${diffSeconds} giây trước`;
    return 'Vừa xong';

  } catch (error) {
    console.error('Lỗi format date:', dateStr, error);
    return 'Không rõ';
  }
};

  // ==================== API CALLS ====================
  const loadGroupedReports = useCallback(async () => {
    setLoading(true);
    try {
      // API MỚI CHUẨN CỦA BẠN LÀ /grouped-pending → TRẢ VỀ { success: true, data: [...] }
      const res = await apiClient.get('/api/reports/grouped-pending');

      // Backend trả về: { success: true, data: [...] }
      const rawData = res.data?.data || res.data || [];

      if (!Array.isArray(rawData)) {
        console.error('Dữ liệu không phải mảng:', rawData);
        setGroupedReports([]);
        return;
      }

      const normalizedData = rawData.map((item: any) => ({
        targetType: item.targetType || item.TargetType || 'RECIPE',
        targetId: item.targetId || item.TargetId || 0,
        targetName: item.targetName || item.TargetName || 'Không xác định',
        authorUsername: item.authorUsername || item.AuthorUsername || 'unknown',
        reportCount: item.reportCount || item.ReportCount || 1,
        lastReportedAt: item.lastReportedAt || item.LastReportedAt || new Date().toISOString(),
        status: item.status || item.Status || 'PENDING'
      }));


      setGroupedReports(normalizedData);

    } catch (error: any) {
      console.error('Lỗi tải grouped reports:', error);
      toast.error('Không thể tải danh sách báo cáo');
      setGroupedReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistoryReports = useCallback(async (page: number = 1) => {
    setLoading(true);
    try {
      const res = await apiClient.get<PaginationData>(
        `/api/reports/processed?page=${page}&pageSize=${pageSize}`
      );
      if (res.status === 200 && res.data) {
        setHistoryReports(res.data.data || []);
        setTotalHistory(res.data.total || 0);
        setHistoryPage(page);
      }
    } catch (error) {
      console.error('Lỗi tải lịch sử:', error);
      toast.error('Không thể tải lịch sử báo cáo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentTab === 'pending') {
      loadGroupedReports();
    } else {
      loadHistoryReports(1);
    }
  }, [currentTab, loadGroupedReports, loadHistoryReports]);

  // ==================== MODAL HANDLERS ====================
  const openReportDetail = async (item: GroupedReport) => {
  setLoading(true);
  try {
    const res = await apiClient.get(
      `/api/reports/target/${item.targetId}?targetType=${item.targetType}`
    );

    const apiData = res.data?.data || res.data;


    if (!apiData || !apiData.reports) {
      toast.error('Không tải được dữ liệu báo cáo');
      return;
    }

    // LẤY RECIPEID + TITLE CHO COMMENT HOẶC RECIPE
    if (apiData.recipeId && apiData.recipeTitle) {
      setCurrentRecipeId(apiData.recipeId);
      setCurrentRecipeTitle(apiData.recipeTitle);
    } else {
      setCurrentRecipeId(null);
      setCurrentRecipeTitle('');
    }

    const reports: Report[] = apiData.reports.map((r: any) => ({
      id: r.id,
      targetId: item.targetId,
      targetName: apiData.targetName,
      authorUsername: apiData.recipeDetail?.authorName || item.authorUsername || 'unknown',
      reporterUsername: r.reporterUsername,
      reason: r.reason,
      status: r.status,
      handledByUsername: r.handledByUsername,
      adminReason: r.handledReason,
      createdAt: r.createdAt,
      targetType: item.targetType,
      descriptionTemp: r.descriptionTemp || apiData.targetDescription
    }));

    let recipe: Recipe | null = null;
    if (item.targetType === 'RECIPE') {
      recipe = apiData.recipeDetail || null;
    }

    // Đánh dấu đang xử lý
    for (const r of reports.filter(x => x.status === 'PENDING')) {
      try {
        await apiClient.post(`/api/reports/${r.id}/start-review`, {});
      } catch { }
    }

    setSelectedRecipe(recipe);
    setSelectedReports(reports);
    toast.success(`Đã tải ${reports.length} báo cáo – Sẵn sàng xử lý!`);

  } catch (error: any) {
    toast.error('Lỗi tải chi tiết: ' + (error?.response?.data?.message || ''));
    console.error(error);
  } finally {
    setLoading(false);
  }
};
  const openHistoryDetail = async (report: Report) => {
    setLoading(true);

    
    const targetId = report.targetId;
    const targetType = report.targetType;

    // LỌC TẤT CẢ CÁC BÁO CÁO CÙNG TARGET + CÙNG LẦN XỬ LÝ (trong 10 giây)
    const sameBatchReports = historyReports.filter(r => {
      if (r.targetId !== targetId) return false;
      if (!r.handledAt || !report.handledAt) return false;
      const timeDiff = Math.abs(
        new Date(r.handledAt).getTime() - new Date(report.handledAt).getTime()
      );
      return timeDiff < 10000 && (r.status === 'RESOLVED' || r.status === 'REJECTED');
    });

    if (sameBatchReports.length === 0) {
      toast.error('Không tìm thấy báo cáo đã xử lý');
      setLoading(false);
      return;
    }

    // LẤY authorUsername TỪ BẤT KỲ REPORT NÀO TRONG BATCH (vì nó giống nhau)
    const authorUsernameFromReport = sameBatchReports[0].authorUsername || 'unknown';

    // Nếu là RECIPE → vẫn cố lấy recipe + tên thật từ API (nếu còn tồn tại)
    let recipe: Recipe | null = null;
    if (targetType === 'RECIPE') {
      try {
        const res = await apiClient.get(`/api/recipes/${targetId}`);
        recipe = res.data?.data || res.data || null;
      } catch (err) {
        console.warn('Công thức đã bị ẩn');
        recipe = null;
      }


      
    }

    // ƯU TIÊN: dùng tên thật từ recipe (nếu có), không thì dùng từ report
    const finalAuthorUsername =
      targetType === 'RECIPE' && recipe?.authorName
        ? recipe.authorName
        : authorUsernameFromReport;

    // DÙ COMMENT BỊ XÓA → VẪN HIỆN ĐÚNG TÊN NGƯỜI VI PHẠM
    setHistoryTargetInfo({
      targetType,
      targetName: sameBatchReports[0].targetName,
      authorUsername: finalAuthorUsername,
      descriptionTemp: sameBatchReports[0].descriptionTemp
    });

    setHistoryDetail({
      recipe,
      reports: sameBatchReports.map(r => ({ ...r, targetType }))
    });

    setLoading(false);
    toast.success(`Đã tải ${sameBatchReports.length} báo cáo đã xử lý`);
  };
  const handleAction = (action: 'violate' | 'reject') => {
    setReasonAction(action);
    setReasonText('');
    setShowReasonModal(true);
  };
const getCommentContent = (desc: string | undefined) => {
  if (!desc) return 'Không có nội dung';
  try {
    const parsed = JSON.parse(desc);
    return parsed.content || desc;
  } catch {
    return desc;
  }
};
  const confirmAction = async () => {
    if (!reasonAction || !reasonText.trim()) {
      toast.error('Vui lòng nhập lý do xử lý');
      return;
    }

    if (selectedReports.length === 0) {
      toast.error('Không có báo cáo nào để xử lý');
      return;
    }

    setProcessing(true);
    const loadingToast = toast.loading('Đang xử lý...');

    try {
      const isViolate = reasonAction === 'violate';
      const targetType = selectedReports[0]?.targetType;
      const targetId = selectedReports[0]?.targetId;

      // Xử lý tất cả báo cáo trước
      for (const report of selectedReports) {
        const url = isViolate
          ? `/api/reports/${report.id}/resolve`
          : `/api/reports/${report.id}/reject`;
        await apiClient.post(url, { reason: reasonText });
      }

      // NẾU LÀ VI PHẠM → GỌI API XỬ LÝ NỘI DUNG THEO LOẠI
      // if (isViolate && targetType && targetId) {
      //   if (targetType === 'RECIPE') {
      //     await apiClient.post(`/api/recipes/${targetId}/hide`, { reason: reasonText });
      //     toast.success('Đã ẩn công thức vi phạm!');
      //   } 
      //   else if (targetType === 'COMMENT') {
      //     await apiClient.post(`/api/comments/${targetId}/hide`, { reason: reasonText });
      //     toast.success('Đã xóa bình luận vi phạm!');
      //   }
      //   else if (targetType === 'USER') {
      //     await apiClient.post(`/api/users/${targetId}/ban`, { reason: reasonText });
      //     toast.success('Đã cấm người dùng vi phạm!');
      //   }
      // }

      toast.dismiss(loadingToast);
      toast.success(isViolate
        ? 'Đã xử lý vi phạm thành công!'
        : 'Đã bỏ qua báo cáo!'
      );

      // Đóng modal + reload danh sách
      setSelectedRecipe(null);
      setSelectedReports([]);
      setShowReasonModal(false);
      setReasonAction(null);
      setReasonText('');
      await loadGroupedReports();

    } catch (error: any) {
      toast.dismiss(loadingToast);
      const msg = error?.response?.data?.message || 'Lỗi khi xử lý';
      toast.error(msg);
      console.error('Lỗi xử lý:', error);
    } finally {
      setProcessing(false);
    }
  };
  // ==================== RENDER COMPONENTS ====================
  const renderRecipeDetails = (recipe: Recipe) => (
    <div className={styles.recipeDetailsContent}>
      {/* Meta info - ĐỂ NGOÀI */}
      <div className={styles.recipeMetaInfo}>
        <div className={styles.metaItem}>
          <strong>Mô tả:</strong>
          <p>{recipe.description || 'Không có mô tả'}</p>
        </div>
        <div className={styles.metaGrid}>
          <div className={styles.metaItem}>
            Thời gian nấu: <strong>{recipe.cookingTime || 0} phút</strong>
          </div>
          <div className={styles.metaItem}>
            Khẩu phần: <strong>{recipe.servingSize || 1} người</strong>
          </div>
          <div className={styles.metaItem}>
            Độ khó: <strong>{DIFFICULTY_MAP[recipe.difficulty || 'EASY']}</strong>
          </div>
        </div>
      </div>

      {/* 1. NGUYÊN LIỆU */}
      {recipe.ingredients && recipe.ingredients.length > 0 && (
        <details className={styles.detailsSection} open>
          <summary>Nguyên liệu ({recipe.ingredients.length})</summary>
          <ul className={styles.ingredientsList}>
            {recipe.ingredients.map((ing, i) => (
              <li key={i}>
                <strong>{ing.name}</strong>: {ing.quantity} {ing.unit || ''}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* 2. CÁC BƯỚC THỰC HIỆN */}
      {recipe.steps && recipe.steps.length > 0 && (
        <details className={styles.detailsSection} open>
          <summary>Các bước thực hiện ({recipe.steps.length})</summary>
          <div className={styles.stepsList}>
            {recipe.steps.map(step => (
              <div key={step.stepNumber} className={styles.stepItem}>
                <div className={styles.stepHeader}>
                  <span className={styles.stepNumber}>Bước {step.stepNumber}</span>
                  {step.title && <strong className={styles.stepTitle}>{step.title}</strong>}
                  <span className={styles.stepTime}>{step.estimatedTime || 0} phút</span>
                </div>
                <p className={styles.stepDescription}>{step.description}</p>

                {/* ẢNH TỪNG BƯỚC */}
                {step.images && step.images.length > 0 && (
                  <div className={styles.stepImagesGrid}>
                    {step.images.map((img, i) => (
                      <img
                        key={i}
                        src={getStepImageUrl(img.imageUrl)}
                        alt={`Bước ${step.stepNumber} - ảnh ${i + 1}`}
                        className={styles.stepImage}
                        onClick={() => window.open(getStepImageUrl(img.imageUrl), '_blank')}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* 3. HÌNH ẢNH PHỤ & VIDEO */}
      {(recipe.images && recipe.images.length > 0) || (recipe.videos && recipe.videos.length > 0) ? (
        <details className={styles.detailsSection} open>
          <summary>
            Hình ảnh phụ & Video ({(recipe.images?.length || 0) + (recipe.videos?.length || 0)})
          </summary>
          <div className={styles.mediaGrid}>
            {recipe.images?.map((img, i) => (
              <img
                key={i}
                src={getImageUrl(img.imageUrl)}
                alt={`Ảnh phụ ${i + 1}`}
                className={styles.mediaImage}
                onClick={() => window.open(getImageUrl(img.imageUrl), '_blank')}
              />
            ))}
            {recipe.videos?.map((vid, i) => (
              <video
                key={i}
                src={getImageUrl(vid.videoUrl)}
                controls
                className={styles.mediaVideo}
              />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
  const totalPages = Math.ceil(totalHistory / pageSize);

  // ==================== MAIN RENDER ====================

  return (
    <div className={styles.mainWrapper}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>
              <i className="fa-solid fa-flag"></i>
              Quản Lý Báo Cáo
            </h1>
            <p className={styles.pageSubtitle}>
              Xử lý các báo cáo vi phạm từ người dùng
            </p>
          </div>
        </div>

        {/* Tabs & Actions */}
        <div className={styles.headerActions}>
          <div className={styles.tabContainer}>
            <button
              type="button"
              className={`${styles.tabBtn} ${currentTab === 'pending' ? styles.active : ''}`}
              onClick={() => setCurrentTab('pending')}
            >
              <i className="fa-solid fa-clock"></i>
              Đang xử lý
              {groupedReports.length > 0 && (
                <span className={styles.tabBadge}>{groupedReports.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${currentTab === 'history' ? styles.active : ''}`}
              onClick={() => setCurrentTab('history')}
            >
              <i className="fa-solid fa-history"></i>
              Lịch sử
            </button>
          </div>

          <button
            type="button"
            className={styles.reloadBtn}
            onClick={() => currentTab === 'pending' ? loadGroupedReports() : loadHistoryReports(1)}
            disabled={loading}
          >
            <i className={`fa-solid fa-rotate-right ${loading ? styles.spinning : ''}`}></i>
            Tải lại
          </button>
        </div>

        {/* Pending Tab */}
        {currentTab === 'pending' && (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Đối tượng</th>
                  <th>Số báo cáo</th>
                  <th>Lần cuối</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className={styles.loading}>
                      <i className="fa-solid fa-spinner fa-spin"></i>
                      Đang tải...
                    </td>
                  </tr>
                ) : groupedReports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className={styles.noData}>
                      <i className="fa-solid fa-inbox"></i>
                      Không có báo cáo nào cần xử lý
                    </td>
                  </tr>
                ) : (
                  groupedReports.map(g => (
                    <tr key={g.targetId}>


                      <td>
                        <div className={styles.targetInfo}>
                          <div className={styles.targetTypeBadge}>
                            {g.targetType === 'RECIPE' && <i className="fa-solid fa-utensils"></i>}
                            {g.targetType === 'USER' && <i className="fa-solid fa-user-slash"></i>}
                            {g.targetType === 'COMMENT' && <i className="fa-solid fa-comment-slash"></i>}
                          </div>
                          <strong>{g.targetName}</strong>
                          <small>@{g.authorUsername}</small>
                        </div>
                      </td>

                      <td>
                        <span className={styles.badge}>{g.reportCount}</span>
                      </td>
                      <td>
                        <span className={styles.dateText}>{formatDate(g.lastReportedAt)}</span>
                      </td>
                      <td>
                        <span className={styles[`status${g.status}`]}>
                          {STATUS_MAP[g.status]?.text}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.actionBtn}
                          onClick={() => openReportDetail(g)}
                        >
                          <i className="fa-solid fa-eye"></i>
                          Xử lý
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* History Tab */}
        {currentTab === 'history' && (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Công thức</th>
                    <th>Người báo</th>
                    <th>Lý do</th>
                    <th>Người xử lý</th>
                    <th>Trạng thái</th>
                    <th>Thời gian</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className={styles.loading}>
                        <i className="fa-solid fa-spinner fa-spin"></i>
                        Đang tải...
                      </td>
                    </tr>
                  ) : historyReports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className={styles.noData}>
                        <i className="fa-solid fa-inbox"></i>
                        Chưa có lịch sử xử lý
                      </td>
                    </tr>
                  ) : (
                    historyReports.map(r => (
                      <tr key={r.id}>
                        <td>
                          <div className={styles.targetInfo}>
                            <strong>{r.targetName}</strong>
                            <small>@{r.authorUsername || 'Đã xóa comment'}</small>
                          </div>
                        </td>
                        <td>@{r.reporterUsername}</td>
                        <td>
                          <span className={styles.reasonBadge}>{r.reason}</span>
                        </td>
                        <td>
                          <strong>{r.handledByUsername || '—'}</strong>
                        </td>
                        <td>
                          <span className={styles[`status${r.status}`]}>
                            {STATUS_MAP[r.status]?.text}
                          </span>
                        </td>
                        <td>
                          <span className={styles.dateText}>{formatDate(r.handledAt)}</span>
                        </td>
                        <td>
                          {r.targetId > 0 ? (
                            <button
                              type="button"
                              className={styles.actionBtn}
                              onClick={() => openHistoryDetail(r)}
                            >
                              <i className="fa-solid fa-eye"></i>
                              Xem
                            </button>
                          ) : (
                            <span className={styles.noAction}>—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className={styles.pagination}>
                <button
                  type="button"
                  onClick={() => loadHistoryReports(historyPage - 1)}
                  disabled={historyPage === 1}
                  className={styles.paginationArrow}
                >
                  <i className="fa-solid fa-chevron-left"></i>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    type="button"
                    className={historyPage === page ? styles.active : ''}
                    onClick={() => loadHistoryReports(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => loadHistoryReports(historyPage + 1)}
                  disabled={historyPage === totalPages}
                  className={styles.paginationArrow}
                >
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal: Report Detail */}
      {/* Modal: Report Detail */}
      {/* Modal: Report Detail */}
      {/* Modal: Report Detail */}
      {(selectedReports.length > 0 || selectedRecipe !== null) && (
        <div className={styles.modal} onClick={() => {
          setSelectedRecipe(null);
          setSelectedReports([]);
        }}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <button
              className={styles.modalClose}
              onClick={() => {
                setSelectedRecipe(null);
                setSelectedReports([]);
              }}
            >
              ×
            </button>

            <h3 className={styles.modalTitle}>
              <i className="fa-solid fa-flag"></i> Xử lý báo cáo
            </h3>

            {selectedReports.length > 0 && (
              <>
                {/* PHẦN HEADER GIỐNG POPUP CÔNG THỨC */}
                {selectedReports[0].targetType === 'RECIPE' && selectedRecipe ? (
                  <div className={styles.recipeHeader}>
                    <img
                      src={getImageUrl(selectedRecipe.thumbnailUrl, 200)}
                      alt={selectedRecipe.title}
                      className={styles.recipeHeaderImage}
                    />
                    <div className={styles.recipeHeaderInfo}>
                      <h2 className={styles.recipeHeaderTitle}>{selectedRecipe.title}</h2>
                      <div className={styles.recipeHeaderMeta}>
                        <div className={styles.authorInfo}>
                          <div className={styles.authorAvatar}>
                            {selectedRecipe.authorName?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div className={styles.authorName}>{selectedReports[0].authorUsername}</div>
                            <div className={styles.recipeDate}>{formatDate(selectedRecipe.createdAt)}</div>
                          </div>
                        </div>
                        <div className={styles.recipeStats}>
  <span>
    <i className="fa-solid fa-heart"></i> 
    {selectedRecipe?.favoriteCount ?? 0} lượt thích
  </span>
  <span>
    <i className="fa-solid fa-comment"></i> 
    {selectedRecipe?.commentsCount ?? 0} bình luận
  </span>
  <span className={styles.reportBadge}>
    <i className="fa-solid fa-flag"></i> {selectedReports.length} báo cáo
  </span>
</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Icon cho USER/COMMENT */
                  <div className={styles.targetIconWrapper}>
                    {selectedReports[0].targetType === 'USER' && (
                      <i className="fa-solid fa-user-slash fa-6x"></i>
                    )}
              {selectedReports[0].targetType === 'COMMENT' && currentRecipeId && (
  <div style={{ textAlign: 'center', margin: '24px 0' }}>
    {currentRecipeId && (
  <div style={{ textAlign: 'center', margin: '32px 0' }}>
    <button
      type="button"
      onClick={() => {
        const url = `/admin/recipes/${currentRecipeId}?commentId=${selectedReports[0].targetId}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '12px',
        background: '#dc2626',
        color: 'white',
        padding: '16px 32px',
        border: 'none',
        borderRadius: '12px',
        fontSize: '1.2rem',
        fontWeight: '700',
        cursor: 'pointer',
        boxShadow: '0 6px 20px rgba(220, 38, 38, 0.4)',
        transition: 'all 0.2s'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = '0 10px 30px rgba(220, 38, 38, 0.5)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 6px 20px rgba(220, 38, 38, 0.4)';
      }}
    >
      NHẢY TỚI BÌNH LUẬN VI PHẠM
      <i className="fa-solid fa-location-crosshairs" style={{ fontSize: '1.4rem' }}></i>
    </button>
    <p style={{ marginTop: '12px', color: '#fca5a5', fontSize: '1rem', fontWeight: '500' }}>
      Công thức: <strong>"{currentRecipeTitle}"</strong> (ID: {currentRecipeId})
    </p>
  </div>
)}
    <p style={{ margin: '12px 0 0', color: '#fca5a5', fontSize: '0.95rem' }}>
      Công thức: <strong>"{currentRecipeTitle}"</strong>
    </p>
  </div>
)}
                  </div>
                )}

                {/* KHỐI DANH SÁCH BÁO CÁO - ĐÃ SỬA THÀNH DROPDOWN */}
                <div className={styles.violationContentWrapper}>
                  <p className={styles.violatorInfo}>
                    Người vi phạm: <strong className={styles.violatorName}>
                      @{selectedReports[0].authorUsername}
                    </strong>
                  </p>

                  {/* DROPDOWN CHO CÁC BÁO CÁO */}
                  <details className={styles.violationReportsDropdown} open>
                    <summary>
                      <i className="fa-solid fa-flag"></i>
                      {selectedReports[0].targetType === 'RECIPE' && 'Các báo cáo vi phạm'}
                      {selectedReports[0].targetType === 'COMMENT' && 'Bình luận vi phạm'}
                      {selectedReports[0].targetType === 'USER' && 'Người dùng vi phạm'}
                      <span className={styles.reportCount}>({selectedReports.length} báo cáo)</span>
                    </summary>

                    <div className={styles.violationReportsContainer}>
                      {selectedReports.map((r, i) => (
                        <div key={r.id} className={styles.violationReportItem}>
                          <div className={styles.reportHeader}>
                            <strong className={styles.reportIndex}>Báo cáo #{i + 1}</strong>
                            <span className={styles.reporterName}>@{r.reporterUsername}</span>
                          </div>

                          <div className={styles.reportContentBox}>
                            <div className={styles.reportReason}>
                              <i className="fa-solid fa-exclamation-triangle"></i>
                              <strong>Lý do:</strong> {r.reason}
                            </div>
                           <div className={styles.reportDescription}>
  "{getCommentContent(r.descriptionTemp)}"
</div>
                          </div>

                          <div className={styles.reportMeta}>
                            <span className={styles.reportDate}>
                              <i className="fa-solid fa-clock"></i> {formatDate(r.createdAt)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              </>
            )}

            {/* Nút hành động */}
            <div className={styles.modalActions}>
              <button
                type="button"
                className={`${styles.modalActionBtn} ${styles.violateBtn}`}
                onClick={() => handleAction('violate')}
              >
                <i className="fa-solid fa-gavel"></i>
                {selectedReports[0]?.targetType === 'RECIPE' && 'Từ chối công thức'}
                {selectedReports[0]?.targetType === 'COMMENT' && 'Xóa bình luận'}
                {selectedReports[0]?.targetType === 'USER' && 'Hạ điểm người dùng'}
              </button>
              <button
                type="button"
                className={`${styles.modalActionBtn} ${styles.rejectBtn}`}
                onClick={() => handleAction('reject')}
              >
                <i className="fa-solid fa-times-circle"></i>
                Bỏ qua báo cáo
              </button>
            </div>

            {/* Xem chi tiết công thức */}
            {selectedRecipe && (
              <details className={styles.recipeDetails}>
                <summary>
                  <i className="fa-solid fa-book-open"></i> Xem nội dung công thức
                </summary>
                {renderRecipeDetails(selectedRecipe)}
              </details>
            )}
          </div>
        </div>
      )}
      {/* Modal: Reason Input */}
      {showReasonModal && (
        <div className={styles.modal} onClick={() => setShowReasonModal(false)}>
          <div
            className={`${styles.modalContent} ${styles.reasonModal}`}
            onClick={e => e.stopPropagation()}
          >
            <button
              className={styles.modalClose}
              onClick={() => setShowReasonModal(false)}
            >
              ×
            </button>

            <h3 className={styles.modalTitle}>
              <i className="fa-solid fa-pen"></i>
              {reasonAction === 'violate' ? 'Xác nhận ẩn bài' : 'Xác nhận bỏ qua'}
            </h3>

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>
                Lý do xử lý: <span className={styles.required}>*</span>
              </label>
              <textarea
                className={styles.formInput}
                value={reasonText}
                onChange={e => setReasonText(e.target.value)}
                placeholder="Nhập lý do chi tiết để người dùng hiểu tại sao báo cáo được xử lý..."
                rows={5}
              />
              <span className={styles.charCount}>
                {reasonText.length} / 500 ký tự
              </span>
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={() => setShowReasonModal(false)}
                disabled={processing}
              >
                <i className="fa-solid fa-times"></i>
                Hủy
              </button>
              <button
                type="button"
                className={styles.confirmBtn}
                onClick={confirmAction}
                disabled={processing || !reasonText.trim()}
              >
                {processing ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-check"></i>
                    Xác nhận
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal: History Detail - RECIPE */}
      {historyDetail && historyTargetInfo && historyTargetInfo.targetType === 'RECIPE' && (
        <div className={styles.modal} onClick={() => {
          setHistoryDetail(null);
          setHistoryTargetInfo(null);
        }}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => {
              setHistoryDetail(null);
              setHistoryTargetInfo(null);
            }}>×</button>

            {/* Header với badge đã xử lý */}
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                <i className="fa-solid fa-flag"></i> Chi tiết báo cáo
              </h3>
              <span className={styles.processedBadge}>
                <i className="fa-solid fa-check-circle"></i> Đã xử lý
              </span>
            </div>

            {/* PHẦN HEADER CÔNG THỨC (NẾU CÒN TỒN TẠI) */}
            {historyDetail.recipe ? (
              <div className={styles.recipeHeader}>
                <img
                  src={getImageUrl(historyDetail.recipe.thumbnailUrl, 200)}
                  alt={historyDetail.recipe.title}
                  className={styles.recipeHeaderImage}
                />
                <div className={styles.recipeHeaderInfo}>
                  <h2 className={styles.recipeHeaderTitle}>{historyDetail.recipe.title}</h2>
                  <div className={styles.recipeHeaderMeta}>
                    <div className={styles.authorInfo}>
                      <div className={styles.authorAvatar}>
                        {historyDetail.recipe.authorUsername?.charAt(0).toUpperCase() || 'U'}

                      </div>
                      <div>

                        <div className={styles.authorName}>{historyTargetInfo.authorUsername}</div>
                        <div className={styles.recipeDate}>{formatDate(historyDetail.recipe.createdAt)}</div>
                      </div>
                    </div>
                    <div className={styles.recipeStats}>
                      <span className={styles.reportBadge}>
                        <i className="fa-solid fa-flag"></i> {historyDetail.reports.length} báo cáo
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.deletedNotice}>
                <i className="fa-solid fa-trash-alt fa-3x"></i>
                <p>Công thức đã bị xóa khỏi hệ thống</p>
              </div>
            )}

            {/* KHỐI DANH SÁCH BÁO CÁO - DROPDOWN */}
            <div className={styles.violationContentWrapper}>
              <p className={styles.violatorInfo}>
                Người vi phạm: <strong className={styles.violatorName}>
                  @{historyTargetInfo.authorUsername}
                </strong>
              </p>

              {/* DROPDOWN CHO CÁC BÁO CÁO */}
              <details className={styles.violationReportsDropdown} open>
                <summary>
                  <i className="fa-solid fa-flag"></i>
                  Công thức đã bị ẩn
                  <span className={styles.reportCount}>({historyDetail.reports.length} báo cáo)</span>
                </summary>

                <div className={styles.violationReportsContainer}>
                  {historyDetail.reports.map((r, i) => (
                    <div key={r.id} className={styles.violationReportItem}>
                      <div className={styles.reportHeader}>
                        <strong className={styles.reportIndex}>Báo cáo #{i + 1}</strong>
                        <span className={styles.reporterName}>@{r.reporterUsername}</span>
                      </div>

                      <div className={styles.reportContentBox}>
                        <div className={styles.reportReason}>
                          <i className="fa-solid fa-exclamation-triangle"></i>
                          <strong>Lý do:</strong> {r.reason}
                        </div>
                        <div className={styles.reportDescription}>
                          "{r.descriptionTemp || historyTargetInfo.targetName || 'Không có nội dung'}"
                        </div>
                      </div>

                      <div className={styles.reportMeta}>
                        <span className={styles.reportDate}>
                          <i className="fa-solid fa-clock"></i> Xử lý: {formatDate(r.handledAt)}
                        </span>
                      </div>
                    
                      {/* Thông tin admin xử lý */}
                      <div className={styles.handlingInfo}>
                        <span>
                          <i className="fa-solid fa-user-shield"></i> {r.handledByUsername || 'Hệ thống'}
                        </span>
                      </div>

                      {r.adminReason && (
                        <div className={styles.adminReason}>
                          <strong>Lý do xử lý:</strong> {r.adminReason}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            </div>

            {/* Xem chi tiết công thức (nếu còn tồn tại) */}
            {historyDetail.recipe && (
              <details className={styles.recipeDetails}>
                <summary>
                  <i className="fa-solid fa-book-open"></i> Xem nội dung công thức (trước khi bị ẩn)
                </summary>
                {renderRecipeDetails(historyDetail.recipe)}
              </details>
            )}
          </div>
        </div>
      )}

      {/* Modal: History Detail - USER/COMMENT */}
      {historyDetail && historyTargetInfo && historyTargetInfo.targetType !== 'RECIPE' && (
        <div className={styles.modal} onClick={() => {
          setHistoryDetail(null);
          setHistoryTargetInfo(null);
        }}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => {
              setHistoryDetail(null);
              setHistoryTargetInfo(null);
            }}>×</button>

            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                <i className="fa-solid fa-history"></i> Báo cáo đã xử lý
              </h3>
              <span className={styles.processedBadge}>
                <i className="fa-solid fa-check-circle"></i> Đã xử lý
              </span>
            </div>

            {/* HEADER GIỐNG RECIPE - BIỂU TƯỢNG BÊN TRÁI + THÔNG TIN BÊN PHẢI */}
            <div className={styles.recipeHeader}>
              {/* Biểu tượng bên trái */}
              <div className={styles.targetIconInHeader}>
                {historyTargetInfo.targetType === 'USER' && (
                  <i className="fa-solid fa-user-slash fa-6x"></i>
                )}
                {historyTargetInfo.targetType === 'COMMENT' && (
                  <i className="fa-solid fa-comment-slash fa-6x"></i>
                )}
              </div>

              {/* Thông tin bên phải */}
              <div className={styles.recipeHeaderInfo}>
                <h2 className={styles.recipeHeaderTitle}>
                  {historyTargetInfo.targetType === 'COMMENT' && 'Bình luận vi phạm'}
                  {historyTargetInfo.targetType === 'USER' && 'Người dùng vi phạm'}
                </h2>
                <div className={styles.recipeHeaderMeta}>
                  <div className={styles.authorInfo}>
                    <div className={styles.authorAvatar}>
                      {historyTargetInfo.authorUsername?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className={styles.authorName}>@{historyTargetInfo.authorUsername}</div>
                      <div className={styles.recipeDate}>
                        {historyTargetInfo.targetType === 'COMMENT' && 'Bình luận đã bị xóa'}
                        {historyTargetInfo.targetType === 'USER' && 'Tài khoản đã bị xử lý'}
                      </div>
                    </div>
                  </div>
                  <div className={styles.recipeStats}>
                    <span className={styles.reportBadge}>
                      <i className="fa-solid fa-flag"></i> {historyDetail.reports.length} báo cáo
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* KHỐI DANH SÁCH BÁO CÁO - DROPDOWN */}
            <div className={styles.violationContentWrapper}>
              <p className={styles.violatorInfo}>
                Người vi phạm: <strong className={styles.violatorName}>
                  @{historyTargetInfo.authorUsername}
                </strong>
              </p>

              {/* DROPDOWN CHO CÁC BÁO CÁO */}
              <details className={styles.violationReportsDropdown} open>
                <summary>
                  <i className="fa-solid fa-flag"></i>
                  {historyTargetInfo.targetType === 'COMMENT' && 'Bình luận đã bị xóa'}
                  {historyTargetInfo.targetType === 'USER' && 'Người dùng đã bị cấm'}
                  <span className={styles.reportCount}>({historyDetail.reports.length} báo cáo)</span>
                </summary>

                <div className={styles.violationReportsContainer}>
                  {historyDetail.reports.map((r, i) => (
                    <div key={r.id} className={styles.violationReportItem}>
                      <div className={styles.reportHeader}>
                        <strong className={styles.reportIndex}>Báo cáo #{i + 1}</strong>
                        <span className={styles.reporterName}>@{r.reporterUsername}</span>
                      </div>

                      <div className={styles.reportContentBox}>
                        <div className={styles.reportReason}>
                          <i className="fa-solid fa-exclamation-triangle"></i>
                          <strong>Lý do:</strong> {r.reason}
                        </div>
                        <div className={styles.reportDescription}>
                          "{r.descriptionTemp || historyTargetInfo.targetName || 'Không có nội dung'}"
                        </div>
                      </div>

                      <div className={styles.reportMeta}>
                        <span className={styles.reportDate}>
                          <i className="fa-solid fa-clock"></i> Xử lý: {formatDate(r.handledAt)}
                        </span>
                      </div>

                      {/* Thông tin admin xử lý */}
                      <div className={styles.handlingInfo}>
                        <span>
                          <i className="fa-solid fa-user-shield"></i> {r.handledByUsername || 'Hệ thống'}
                        </span>
                      </div>

                      {r.adminReason && (
                        <div className={styles.adminReason}>
                          <strong>Lý do xử lý:</strong> {r.adminReason}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}