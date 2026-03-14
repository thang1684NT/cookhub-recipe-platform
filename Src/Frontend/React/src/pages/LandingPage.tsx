import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ChefHat, Star, Clock, Users, Heart, TrendingUp, Award, Globe, Plus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import styles from '../styles/LandingPage.module.scss';

interface FeaturedRecipe {
  id: number;
  title: string;
  authorName: string;
  country: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  cookingTime: number;
  servingSize: number;
  rating: number;
  favoriteCount: number;
  thumbnail: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';
const resolveMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE_URL}${url}`;
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [featuredRecipes, setFeaturedRecipes] = useState<FeaturedRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Map API recipe to UI format
  const mapRecipeFromApi = (recipe: any): FeaturedRecipe => ({
    id: recipe.id,
    title: recipe.title,
    authorName: recipe.authorName || `#${recipe.authorId}`,
    country: recipe.countryName || '',
    difficulty: recipe.difficulty || 'EASY',
    cookingTime: recipe.cookingTime || 0,
    servingSize: recipe.servingSize || 0,
    rating: recipe.averageRating || 0,
    favoriteCount: recipe.favoriteCount ?? recipe.likesCount ?? 0,
    thumbnail: resolveMediaUrl(recipe.thumbnailUrl) || '/RecipeImg.png'
  });

  // Load featured recipes from API
  useEffect(() => {
    const loadFeaturedRecipes = async () => {
      try {
        const params = new URLSearchParams({
          page: '1',
          pageSize: '10',
          status: 'APPROVED' // Only get approved recipes
        });

        const result = await apiClient.get<any>(`/api/recipes?${params.toString()}`);

        if (result.status === 200 && result.data?.recipes) {
          const recipes = result.data.recipes
            .map(mapRecipeFromApi)
            .filter((recipe: FeaturedRecipe) => recipe.rating && recipe.rating > 0) // Only show recipes with ratings
            .slice(0, 10); // Limit to 10 recipes
          
          setFeaturedRecipes(recipes);
        }
      } catch (error) {
        console.error('Error loading featured recipes:', error);
        // Fallback to empty array if API fails
        setFeaturedRecipes([]);
      } finally {
        setLoading(false);
      }
    };

    loadFeaturedRecipes();
  }, []);
  
  // Lấy công thức có rating cao nhất
  const topRatedRecipe = featuredRecipes.length > 0 
    ? featuredRecipes.reduce((prev, current) => (prev.rating > current.rating) ? prev : current)
    : null;

  const getDifficultyText = (difficulty: string) => {
    const map: Record<string, string> = {
      EASY: 'Dễ',
      MEDIUM: 'Trung bình',
      HARD: 'Khó'
    };
    return map[difficulty] || difficulty;
  };

  const getDifficultyColor = (difficulty: string) => {
    const map: Record<string, string> = {
      EASY: 'green',
      MEDIUM: 'orange',
      HARD: 'red'
    };
    return map[difficulty] || 'gray';
  };

  const handleRecipeClick = (recipeId: number) => {
    navigate('/login', { 
      state: { 
        message: 'Đăng nhập để xem chi tiết công thức này!',
        redirectTo: `/recipes/${recipeId}`
      }
    });
  };

  const handleAuthAction = (action: 'login' | 'register') => {
    navigate(`/${action}`);
  };

  return (
    <div className={styles.landingPage}>
      {/* Topbar */}
      <header className={styles.topbar}>
        <div className={styles.topbarLeft}>
          <button
            type="button"
            className={styles.logoWrapper}
            onClick={() => navigate('/')}
          >
            <ChefHat className={styles.logoIcon} size={24} />
            <div className={styles.logoText}>CookHub</div>
          </button>
        </div>

        <div className={styles.topbarCenter} />

        <div className={styles.topbarRight}>
          <button
            type="button"
            className={styles.createButton}
            onClick={() => navigate('/login')}
          >
            <Plus size={18} />
            <span>Tạo công thức</span>
          </button>

          <button
            type="button"
            className={styles.loginButton}
            onClick={() => handleAuthAction('login')}
          >
            Đăng nhập
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroContent}>
          <h1>
            Khám phá thế giới ẩm thực trong tầm tay bạn
          </h1>
          <p>
            Hơn 10,000+ công thức từ cộng đồng đầu bếp khắp thế giới. 
            Từ món ăn truyền thống đến sáng tạo ẩm thực hiện đại, tất cả đều có tại CookHub.
          </p>
          <div className={styles.heroActions}>
            <button 
              className={styles.primaryBtn}
              onClick={() => handleAuthAction('register')}
            >
              <Users size={20} />
              Đăng ký miễn phí
            </button>
            <button 
              className={styles.secondaryBtn}
              onClick={() => handleAuthAction('login')}
            >
              <Heart size={20} />
              Đăng nhập khám phá
            </button>
          </div>
        </div>
        <div className={styles.topRatedRecipeCard}>
          {loading ? (
            <div className={styles.loadingCard}>
              <div className={styles.loadingSkeleton}></div>
              <div className={styles.loadingSkeleton}></div>
              <div className={styles.loadingSkeleton}></div>
            </div>
          ) : topRatedRecipe ? (
            <>
              <div className={styles.topRatedBadge}>
                <Star size={16} />
                <span>Công thức nổi bật</span>
              </div>
              <div className={styles.recipeImage}>
                <img src={topRatedRecipe.thumbnail} alt={topRatedRecipe.title} />
              </div>
              <div className={styles.recipeContent}>
                <h3>{topRatedRecipe.title}</h3>
                <p className={styles.recipeAuthor}>by {topRatedRecipe.authorName}</p>
                <div className={styles.recipeStats}>
                  <div className={styles.rating}>
                    <Star size={16} fill="#fbbf24" color="#fbbf24" />
                    <span>{topRatedRecipe.rating}</span>
                  </div>
                  <div className={styles.difficulty}>
                    <span className={`${styles.difficultyBadge} ${styles[topRatedRecipe.difficulty.toLowerCase()]}`}>
                      {getDifficultyText(topRatedRecipe.difficulty)}
                    </span>
                  </div>
                </div>
                <button 
                  className={styles.viewRecipeBtn}
                  onClick={() => handleRecipeClick(topRatedRecipe.id)}
                >
                  Xem công thức
                </button>
              </div>
            </>
          ) : (
            <div className={styles.emptyCard}>
              <ChefHat size={48} />
              <h3>Chưa có công thức nào</h3>
              <p>Hãy là người đầu tiên chia sẻ công thức!</p>
              <button 
                className={styles.viewRecipeBtn}
                onClick={() => handleAuthAction('register')}
              >
                Đăng ký ngay
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.featuresSection}>
        <div className={styles.sectionHeader}>
          <h2>Tại sao chọn CookHub?</h2>
          <p>Nền tảng ẩm thực toàn diện cho mọi đầu bếp</p>
        </div>
        <div className={styles.featuresGrid}>
          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <Award size={32} />
            </div>
            <h3>Công thức chất lượng</h3>
            <p>Mỗi công thức đều được cộng đồng kiểm duyệt và đánh giá, đảm bảo chất lượng và độ tin cậy cao.</p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <TrendingUp size={32} />
            </div>
            <h3>Học hỏi & Phát triển</h3>
            <p>Theo dõi tiến trình nấu ăn, nhận phản hồi và cải thiện kỹ năng cùng cộng đồng.</p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <Users size={32} />
            </div>
            <h3>Cộng đồng sôi nổi</h3>
            <p>Kết nối với các đầu bếp khác, chia sẻ kinh nghiệm và học hỏi từ những người cùng đam mê.</p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <Heart size={32} />
            </div>
            <h3>Lưu trữ yêu thích</h3>
            <p>Lưu lại những công thức yêu thích, tạo bộ sưu tập riêng và truy cập mọi lúc mọi nơi.</p>
          </div>
        </div>
      </section>

      {/* Featured Recipes Section */}
      <section className={styles.featuredSection}>
        <div className={styles.sectionHeader}>
          <h2>Công thức nổi bật</h2>
          <p>Khám phá những món ăn được yêu thích nhất cộng đồng</p>
        </div>
        <div className={styles.recipesGrid}>
          {loading ? (
            // Loading skeletons
            Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={styles.recipeCard}>
                <div className={styles.recipeImage}>
                  <div className={styles.loadingSkeleton}></div>
                </div>
                <div className={styles.recipeContent}>
                  <div className={styles.loadingSkeleton}></div>
                  <div className={styles.loadingSkeleton}></div>
                  <div className={styles.loadingSkeleton}></div>
                </div>
              </div>
            ))
          ) : featuredRecipes.length > 0 ? (
            featuredRecipes.map((recipe) => (
              <div 
                key={recipe.id} 
                className={styles.recipeCard}
                onClick={() => handleRecipeClick(recipe.id)}
              >
                <div className={styles.recipeImage}>
                  <img 
                    src={recipe.thumbnail} 
                    alt={recipe.title}
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      img.src = '/RecipeImg.png';
                    }}
                  />
                  <div className={`${styles.difficultyBadge} ${styles[getDifficultyColor(recipe.difficulty)]}`}>
                    {getDifficultyText(recipe.difficulty)}
                  </div>
                </div>
                <div className={styles.recipeContent}>
                  <h3>{recipe.title}</h3>
                  <div className={styles.recipeMeta}>
                    <div className={styles.metaItem}>
                      <Globe size={14} />
                      <span>{recipe.country}</span>
                    </div>
                    <div className={styles.metaItem}>
                      <Clock size={14} />
                      <span>{recipe.cookingTime}p</span>
                    </div>
                    <div className={styles.metaItem}>
                      <Users size={14} />
                      <span>{recipe.servingSize} người</span>
                    </div>
                  </div>
                  <div className={styles.recipeStats}>
                    <div className={styles.stat}>
                      <Star size={14} className={styles.starIcon} />
                      <span>{recipe.rating}</span>
                    </div>
                    <div className={styles.stat}>
                      <Heart size={14} className={styles.heartIcon} />
                      <span>{recipe.favoriteCount}</span>
                    </div>
                  </div>
                  <div className={styles.recipeAuthor}>
                    <span>bởi {recipe.authorName}</span>
                  </div>
                </div>
                <div className={styles.overlay}>
                  <p>Đăng nhập để xem chi tiết</p>
                </div>
              </div>
            ))
          ) : (
            <div className={styles.emptyState}>
              <ChefHat size={64} />
              <h3>Chưa có công thức nào</h3>
              <p>Cộng đồng chưa chia sẻ công thức nào. Hãy là người đầu tiên!</p>
              <button 
                className={styles.primaryBtn}
                onClick={() => handleAuthAction('register')}
              >
                Đăng ký và chia sẻ công thức đầu tiên
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaContent}>
          <h2>Sẵn sàng bắt đầu hành trình ẩm thực?</h2>
          <p>Tham gia cộng đồng CookHub ngay hôm nay và khám phá vô vàn công thức tuyệt vời!</p>
          <div className={styles.ctaActions}>
            <button 
              className={styles.primaryBtn}
              onClick={() => handleAuthAction('register')}
            >
              Đăng ký ngay
            </button>
            <button 
              className={styles.secondaryBtn}
              onClick={() => handleAuthAction('login')}
            >
              Đã có tài khoản? Đăng nhập
            </button>
          </div>
        </div>
        
        <div className={styles.ctaFooter}>
          <div className={styles.ctaSectionLinks}>
            <div className={styles.ctaLinkGroup}>
              <h4>Hỗ trợ</h4>
              <ul>
                <li><a href="#help">Trợ giúp</a></li>
                <li><a href="#contact">Liên hệ</a></li>
                <li><a href="#privacy">Chính sách bảo mật</a></li>
              </ul>
            </div>
            <div className={styles.ctaLinkGroup}>
              <h4>Kết nối</h4>
              <div className={styles.socialLinks}>
                <a href="#facebook"><i className="fab fa-facebook"></i></a>
                <a href="#instagram"><i className="fab fa-instagram"></i></a>
                <a href="#youtube"><i className="fab fa-youtube"></i></a>
                <a href="#tiktok"><i className="fab fa-tiktok"></i></a>
              </div>
            </div>
          </div>
          <div className={styles.ctaBottom}>
            <p>&copy; 2024 CookHub. All rights reserved.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
