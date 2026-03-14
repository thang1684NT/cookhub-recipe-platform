import React from 'react';
import type { NutritionAnalysisResponse } from '../services/geminiService';
import styles from '../styles/NutritionAnalysisModal.module.scss';

interface NutritionAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: NutritionAnalysisResponse | null;
  loading: boolean;
  onReAnalyze: () => void;
}

const NutritionAnalysisModal: React.FC<NutritionAnalysisModalProps> = ({
  isOpen,
  onClose,
  data,
  loading,
  onReAnalyze
}) => {
  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>
            <i className="fa-solid fa-heart-pulse"></i>
            Phân tích dinh dưỡng theo AI
          </h2>
          <div className={styles.headerActions}>
            <button
              className={styles.reanalyzeButton}
              onClick={onReAnalyze}
              disabled={loading}
              title="Phân tích lại dữ liệu mới nhất"
            >
              <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`}></i>
              <span>Phân tích lại</span>
            </button>
            <button className={styles.closeButton} onClick={onClose}>
              <i className="fa-solid fa-times"></i>
            </button>
          </div>
        </div>

        <div className={styles.modalBody}>
          {loading ? (
            <div className={styles.loadingContainer}>
              <div className={styles.spinner}></div>
              <p>Đang phân tích dinh dưỡng...</p>
            </div>
          ) : data ? (
            <>
              {/* Tổng quan dinh dưỡng */}
              <section className={styles.section}>
                <p style={{ color: '#ef4444', fontStyle: 'italic', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                  *Kết quả chỉ mang tính chất tham khảo và có thể có sai số
                </p>
                <h3 className={styles.sectionTitle}>
                  <i className="fa-solid fa-chart-pie"></i>
                  Tổng quan dinh dưỡng
                </h3>
                <div className={styles.nutritionGrid}>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.calories)}</div>
                    <div className={styles.nutritionLabel}>Calo</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.protein)}g</div>
                    <div className={styles.nutritionLabel}>Protein</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.carbs)}g</div>
                    <div className={styles.nutritionLabel}>Carbs</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.fat)}g</div>
                    <div className={styles.nutritionLabel}>Chất béo</div>
                  </div>
                </div>
                <div className={styles.nutritionGrid}>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.fiber)}g</div>
                    <div className={styles.nutritionLabel}>Chất xơ</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.sugar)}g</div>
                    <div className={styles.nutritionLabel}>Đường</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{Math.round(data.sodium)}mg</div>
                    <div className={styles.nutritionLabel}>Natri</div>
                  </div>
                  <div className={styles.nutritionCard}>
                    <div className={styles.nutritionValue}>{data.servingSize}</div>
                    <div className={styles.nutritionLabel}>Khẩu phần</div>
                  </div>
                </div>
              </section>

              {/* Chi tiết nguyên liệu */}
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <i className="fa-solid fa-list"></i>
                  Chi tiết nguyên liệu
                </h3>
                <div className={styles.ingredientsTable}>
                  <table>
                    <thead>
                      <tr>
                        <th>Nguyên liệu</th>
                        <th>Số lượng</th>
                        <th>Calo</th>
                        <th>Protein</th>
                        <th>Carbs</th>
                        <th>Fat</th>
                        <th>Xơ</th>
                        <th>Đường</th>
                        <th>Natri</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.ingredientBreakdown.map((ingredient, index) => (
                        <tr key={index}>
                          <td>
                            <div className={styles.ingredientName}>
                              <strong>{ingredient.name}</strong>
                            </div>
                          </td>
                          <td>{ingredient.quantity} {ingredient.unit}</td>
                          <td>{Math.round(ingredient.calories)}</td>
                          <td>{ingredient.protein}g</td>
                          <td>{ingredient.carbs}g</td>
                          <td>{ingredient.fat}g</td>
                          <td>{ingredient.fiber}g</td>
                          <td>{ingredient.sugar}g</td>
                          <td>{ingredient.sodium}mg</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Lợi ích sức khỏe */}
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <i className="fa-solid fa-heart"></i>
                  Lợi ích sức khỏe
                </h3>
                <div className={styles.healthInfo}>
                  <div className={`${styles.healthCard} ${styles.benefits}`}>
                    <h4>
                      <i className="fa-solid fa-check-circle"></i>
                      Lợi ích
                    </h4>
                    <p>{data.benefits}</p>
                  </div>
                  <div className={`${styles.healthCard} ${styles.warnings}`}>
                    <h4>
                      <i className="fa-solid fa-exclamation-triangle"></i>
                      Cảnh báo
                    </h4>
                    <p>{data.warnings}</p>
                  </div>
                </div>
              </section>

              {/* Đối tượng phù hợp */}
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <i className="fa-solid fa-users"></i>
                  Đối tượng phù hợp
                </h3>
                <div className={`${styles.healthCard} ${styles.recommendations}`}>
                  <p>{data.suitableFor}</p>
                </div>
              </section>

              {/* Khuyến nghị */}
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <i className="fa-solid fa-lightbulb"></i>
                  Khuyến nghị
                </h3>
                <div className={`${styles.healthCard} ${styles.recommendations}`}>
                  <p>{data.recommendations}</p>
                </div>
              </section>

              {/* Dị ứng và chế độ ăn */}
              <section className={styles.section}>
                <div className={styles.healthInfo}>
                  <div className={`${styles.healthCard} ${styles.info}`}>
                    <h4>
                      <i className="fa-solid fa-allergies"></i>
                      Dị ứng tiềm năng
                    </h4>
                    <div className={styles.pillList}>
                      {data.allergens.map((allergen, index) => (
                        <span key={index} className={`${styles.pill} ${styles.allergen}`}>
                          {allergen}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className={`${styles.healthCard} ${styles.info}`}>
                    <h4>
                      <i className="fa-solid fa-utensils"></i>
                      Chế độ ăn phù hợp
                    </h4>
                    <div className={styles.pillList}>
                      {data.dietTypes.map((dietType, index) => (
                        <span key={index} className={`${styles.pill} ${styles.diet}`}>
                          {dietType}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <div className={styles.errorContainer}>
              <i className="fa-solid fa-exclamation-circle"></i>
              <p>Không thể phân tích dinh dưỡng</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NutritionAnalysisModal;
