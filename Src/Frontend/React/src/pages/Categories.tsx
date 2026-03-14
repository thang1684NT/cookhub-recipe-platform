import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getCategories } from '../services/recipeService';
import { apiClient } from '../services/apiClient';
import type { Category } from '../types/recipe.types';
import styles from '../styles/Categories.module.scss';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';
const resolveMediaUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${API_BASE_URL}${url}`;
};

// Danh sách các danh mục có sẵn (default categories)
const DEFAULT_CATEGORIES = [
    'món sáng',
    'món tráng miệng',
    'súp & canh',
    'món nhẹ',
    'salad',
    'món thịt',
    'món chay',
    'món nướng',
    'cơm & cháo',
    'mì & bún',
    'bánh & bánh mì',
    'đồ uống',
    'món ăn healthy'
];

// Ảnh cố định cho các danh mục có sẵn
const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
    'món sáng': '/Món Sáng.jpg',
    'món tráng miệng': '/Tráng miệng.jpg',
    'súp & canh': '/súp và canh.webp',
    'món nhẹ': '/món nhẹ.jpg',
    'salad': '/salad.jpg',
    'món thịt': '/món thịt.jpg',
    'món chay': '/Món chay.webp',
    'món nướng': '/món nướng.jpg',
    'cơm & cháo': '/cháo.webp',
    'mì & bún': '/Mì và Bún.webp',
    'bánh & bánh mì': '/Bánh & Bánh Mì.webp',
    'đồ uống': '/Cam Vắt.jpg',
    'món ăn healthy': '/món ăn healthy.jpg'
};

// Kiểm tra xem category có phải là danh mục có sẵn không
const isDefaultCategory = (categoryName: string): boolean => {
    return DEFAULT_CATEGORIES.includes(categoryName.toLowerCase());
};

// Lấy ảnh cố định cho danh mục có sẵn
const getDefaultCategoryImage = (categoryName: string): string => {
    const lowerName = categoryName.toLowerCase();
    return DEFAULT_CATEGORY_IMAGES[lowerName] || '/RecipeImg.png';
};

// Extend the Category type to include the properties we need
interface ExtendedCategory extends Category {
    thumbnailUrl?: string;
    recipesCount?: number;
}

const Categories = () => {
    const navigate = useNavigate();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                // Fetch categories
                const categoriesData = await getCategories();
                setCategories(categoriesData);

                // Xử lý ảnh cho từng category:
                // - Danh mục có sẵn: dùng ảnh cố định
                // - Danh mục người dùng tự thêm: lấy ảnh từ công thức đầu tiên
                const usedRecipeIds = new Set<number>();
                const categoriesWithThumbnails = await Promise.all(
                    categoriesData.map(async (category) => {
                        // Nếu là danh mục có sẵn, dùng ảnh cố định
                        if (isDefaultCategory(category.name)) {
                            return {
                                ...category,
                                thumbnailUrl: getDefaultCategoryImage(category.name)
                            };
                        }
                        
                        // Nếu là danh mục người dùng tự thêm, lấy ảnh từ công thức
                        try {
                            const params = new URLSearchParams({
                                categoryId: String(category.id),
                                page: '1',
                                pageSize: '10',
                                status: 'APPROVED',
                                sortBy: 'RATING'
                            });
                            const result = await apiClient.get<any>(`/api/recipes?${params.toString()}`);
                            
                            if (result.status === 200 && result.data?.recipes && result.data.recipes.length > 0) {
                                // Tìm công thức chưa được sử dụng
                                const availableRecipe = result.data.recipes.find(
                                    (recipe: any) => recipe.id && !usedRecipeIds.has(recipe.id)
                                ) || result.data.recipes[0];
                                
                                if (availableRecipe.id) {
                                    usedRecipeIds.add(availableRecipe.id);
                                }
                                
                                return {
                                    ...category,
                                    thumbnailUrl: resolveMediaUrl(availableRecipe.thumbnailUrl) || '/RecipeImg.png'
                                };
                            }
                            return {
                                ...category,
                                thumbnailUrl: '/RecipeImg.png'
                            };
                        } catch (err) {
                            console.error(`Error fetching thumbnail for category ${category.id}:`, err);
                            return {
                                ...category,
                                thumbnailUrl: '/RecipeImg.png'
                            };
                        }
                    })
                );
                
                setCategories(categoriesWithThumbnails);
                setError('');
            } catch (err) {
                console.error('Error fetching data:', err);
                setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleCategoryClick = (categoryId: number) => {
        navigate(`/home?categoryId=${categoryId}`);
    };


    if (loading) {
        return <div className={styles.loading}>Đang tải danh mục...</div>;
    }

    if (error) {
        return <div className={styles.error}>{error}</div>;
    }

    // Filter categories based on search query
    const filteredCategories = searchQuery.trim()
        ? categories.filter(category =>
            category.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
        )
        : categories;

    // Calculate total recipes from all categories
    const totalRecipesFromCategories = categories.reduce((sum, category) => sum + (category.recipesCount || 0), 0);

    // Stats data
    const stats = [
        { number: categories.length, label: 'Danh mục' },
        { number: totalRecipesFromCategories, label: 'Công thức đang sử dụng' }
    ];

    return (
        <div className={styles.pageContainer}>
            <div className={styles.mainContent}>
                <div className={styles.pageHeader}>
                    <div className={styles.headerTop}>
                        <div>
                            <h1 className={styles.pageTitle}>📁 Khám phá Danh mục</h1>
                            <p className={styles.pageSubtitle}>Tìm kiếm công thức yêu thích theo danh mục món ăn</p>
                        </div>
                        <div className={styles.searchContainer}>
                            <input
                                type="text"
                                placeholder="Tìm kiếm danh mục..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={styles.searchInput}
                            />
                            <button className={styles.searchButton} type="button" aria-label="Tìm kiếm">
                                <Search size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                <div className={styles.statsSection}>
                    <div className={styles.statsGrid}>
                        {stats.map((stat, index) => (
                            <div key={index} className={styles.statItem}>
                                <div className={styles.statNumber}>{stat.number.toLocaleString()}</div>
                                <div className={styles.statLabel}>{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className={styles.categoryGrid}>
                    {filteredCategories.length > 0 ? (
                        filteredCategories.map((category: ExtendedCategory) => {
                            const thumbnailUrl = category.thumbnailUrl || '/RecipeImg.png';

                            return (
                                <div
                                    key={category.id}
                                    className={styles.categoryCard}
                                    onClick={() => handleCategoryClick(category.id)}
                                >
                                    <img 
                                        src={thumbnailUrl} 
                                        alt={category.name}
                                        className={styles.categoryBackground}
                                        onError={(e) => {
                                            const img = e.target as HTMLImageElement;
                                            img.src = '/RecipeImg.png';
                                        }}
                                    />
                                    <div className={styles.categoryOverlay}>
                                        <div className={styles.categoryName}>{category.name}</div>
                                        <div className={styles.categoryCount}>
                                            {category.recipesCount || 0} công thức đang sử dụng
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className={styles.noResults}>
                            <p>Không tìm thấy danh mục nào phù hợp với "{searchQuery}"</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Categories;
