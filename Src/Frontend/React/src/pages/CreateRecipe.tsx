import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRecipe, getCategories, getCountries, getTags, createCategory, createCountry } from '../services/recipeService';
import type { Category, Country, CreateRecipeInput, IngredientInput, StepInput, Tag } from '../types/recipe.types';
import styles from '../styles/CreateRecipe.module.scss';

const DEFAULT_INGREDIENT: IngredientInput = { name: '', quantity: '', unit: '' };
const DEFAULT_STEP: StepInput = { title: '', description: '', images: [] };

const difficultyOptions = [
    { label: 'Dễ', value: 'EASY' },
    { label: 'Trung bình', value: 'MEDIUM' },
    { label: 'Khó', value: 'HARD' }
];

const CreateRecipe = () => {
    const navigate = useNavigate();

    const [categories, setCategories] = useState<Category[]>([]);
    const [createdCategories, setCreatedCategories] = useState<Category[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [availableTags, setAvailableTags] = useState<Tag[]>([]);
    const [optionError, setOptionError] = useState('');

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [countryId, setCountryId] = useState('');
    const [newCountryName, setNewCountryName] = useState('');
    const [newCountryCode, setNewCountryCode] = useState('');
    const [creatingCountry, setCreatingCountry] = useState(false);
    const [countryError, setCountryError] = useState<string>('');
    const [showAddCountry, setShowAddCountry] = useState(false);
    const [cookingTime, setCookingTime] = useState('');
    const [servingSize, setServingSize] = useState('');
    const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD' | ''>('');
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [categoryError, setCategoryError] = useState<string>('');
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState<string[]>([]);
    const [selectedTagNames, setSelectedTagNames] = useState<string[]>([]);

    const [ingredients, setIngredients] = useState<IngredientInput[]>([DEFAULT_INGREDIENT]);
    const [steps, setSteps] = useState<StepInput[]>([DEFAULT_STEP]);

    const [thumbnail, setThumbnail] = useState<File | null>(null);
    const [images, setImages] = useState<File[]>([]);
    const [videos, setVideos] = useState<File[]>([]);

    const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const loadOptions = async () => {
            try {
                const [categoryData, countryData, tagData] = await Promise.all([getCategories(), getCountries(), getTags()]);
                setCategories(categoryData);
                setCountries(countryData);
                setAvailableTags(tagData);
                setOptionError('');
            } catch (error) {
                console.error(error);
                setOptionError('Không thể tải danh mục/quốc gia/tag. Vui lòng thử lại sau.');
            }
        };
        loadOptions();
    }, []);

    const handleCategoryToggle = (categoryId: number) => {
        setSelectedCategories(prev =>
            prev.includes(categoryId)
                ? prev.filter(id => id !== categoryId)
                : [...prev, categoryId]
        );
    };

    const handleCreateCategory = async () => {
        const name = newCategoryName.trim();
        if (!name) return;
        try {
            setCreatingCategory(true);
            setCategoryError('');
            const created = await createCategory({ name });
            setCreatedCategories(prev => [...prev, created]);
            setSelectedCategories(prev => [...prev, created.id]);
            setNewCategoryName('');
        } catch (e) {
            setCategoryError((e as Error).message || 'Không thể tạo danh mục.');
        } finally {
            setCreatingCategory(false);
        }
    };

    const handleRemoveCreatedCategory = (categoryId: number) => {
        setSelectedCategories(prev => prev.filter(id => id !== categoryId));
        setCreatedCategories(prev => prev.filter(category => category.id !== categoryId));
    };

    const handleCreateCountry = async () => {
        const name = newCountryName.trim();
        const code = newCountryCode.trim().toUpperCase();
        if (!name) return;
        try {
            setCreatingCountry(true);
            setCountryError('');
            const created = await createCountry({ name, code: code || undefined });
            setCountries(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
            setCountryId(String(created.id));
            setNewCountryName('');
            setNewCountryCode('');
        } catch (e) {
            setCountryError((e as Error).message || 'Không thể tạo quốc gia.');
        } finally {
            setCreatingCountry(false);
        }
    };

    const categoryMap = useMemo(() => {
        const byId = new Map<number, Category>();
        categories.forEach(c => byId.set(c.id, c));
        createdCategories.forEach(c => byId.set(c.id, c));
        return byId;
    }, [categories, createdCategories]);

    const selectedCategoryChips = selectedCategories
        .map(id => categoryMap.get(id))
        .filter((c): c is Category => Boolean(c));

    const addIngredient = () => setIngredients(prev => [...prev, { ...DEFAULT_INGREDIENT }]);

    const removeIngredient = (index: number) => {
        setIngredients(prev => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
    };

    const updateIngredient = (index: number, field: keyof IngredientInput, value: string) => {
        setIngredients(prev => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
    };

    const addStep = () => setSteps(prev => [...prev, { ...DEFAULT_STEP }]);

    const removeStep = (index: number) => {
        setSteps(prev => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
    };

    const updateStep = (index: number, field: keyof StepInput, value: string) => {
        setSteps(prev => prev.map((item, i) => {
            if (i !== index) return item;
            if (field === 'estimatedTime') {
                const numeric = value ? Number(value) : undefined;
                return { ...item, estimatedTime: numeric };
            }
            return { ...item, [field]: value };
        }));
    };

    const updateStepImages = (index: number, files: FileList | null) => {
        if (!files) return;
        const fileList = Array.from(files);
        setSteps(prev => prev.map((item, i) => (i === index ? { ...item, images: [...(item.images || []), ...fileList] } : item)));
    };

    const removeStepImage = (stepIndex: number, imageIndex: number) => {
        setSteps(prev => prev.map((item, i) => {
            if (i !== stepIndex || !item.images) return item;
            return { ...item, images: item.images.filter((_, idx) => idx !== imageIndex) };
        }));
    };

    const handleTagKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            commitTag();
        }
    };

    const handleCategoryKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            if (!creatingCategory && newCategoryName.trim()) {
                handleCreateCategory();
            }
        }
    };

    const commitTag = () => {
        const raw = tagInput.trim();
        if (!raw) return;
        const parts = raw.split(',').map(tag => tag.trim()).filter(Boolean);
        setTags(prev => Array.from(new Set([...prev, ...parts])));
        setTagInput('');
    };

    const handleRemoveTagChip = (tag: string) => {
        setSelectedTagNames(prev => prev.filter(name => name !== tag));
        setTags(prev => prev.filter(item => item !== tag));
    };

    const handleTagToggle = (tagName: string) => {
        setSelectedTagNames(prev =>
            prev.includes(tagName)
                ? prev.filter(n => n !== tagName)
                : [...prev, tagName]
        );
    };

    const removeAttachment = (setter: React.Dispatch<React.SetStateAction<File[]>>, index: number) => {
        setter(prev => prev.filter((_, i) => i !== index));
    };

    const handleThumbnailClick = () => {
        if (thumbnailInputRef.current) {
            thumbnailInputRef.current.click();
        }
    };

    const canSubmit = title.trim().length > 0 && thumbnail !== null && !isSubmitting;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!canSubmit) return;
        try {
            setIsSubmitting(true);
            setStatusMessage(null);

            const payload: CreateRecipeInput = {
                title,
                description,
                countryId: countryId ? Number(countryId) : undefined,
                cookingTime: cookingTime ? Number(cookingTime) : undefined,
                servingSize: servingSize ? Number(servingSize) : undefined,
                difficulty: difficulty || undefined,
                categoryIds: selectedCategories,
                tagNames: Array.from(new Set([...selectedTagNames, ...tags])),
                ingredients: ingredients,
                steps: steps,
                thumbnail,
                images,
                videos
            };

            const response = await createRecipe(payload);
            if (response.status === 200) {
                navigate('/recipes');
            } else {
                throw new Error(response.message || 'Không thể tạo công thức.');
            }
        } catch (error) {
            console.error(error);
            setStatusMessage({ type: 'error', message: (error as Error).message || 'Đã xảy ra lỗi, vui lòng thử lại.' });
        } finally {
            setIsSubmitting(false);
        }
    };


    return (
        <div className={styles.page}>
            <form onSubmit={handleSubmit}>
                {/* Header with buttons */}
                <div className={styles.header}>
                    <div className={styles.titleGroup}>
                        <h1>✨ Tạo công thức mới</h1>
                        <p>Chia sẻ món ăn ngon của bạn với cộng đồng</p>
                    </div>
                    <div className={styles.headerActions}>
                        <button type="submit" className={styles.saveButton} disabled={!canSubmit}>
                            💾 {isSubmitting ? 'Đang lưu...' : 'Lưu công thức'}
                        </button>
                    </div>
                </div>

                {optionError && <div className={`${styles.statusMessage} ${styles.error}`}>{optionError}</div>}
                {statusMessage && (
                    <div className={`${styles.statusMessage} ${statusMessage.type === 'success' ? styles.success : styles.error}`}>
                        {statusMessage.message}
                    </div>
                )}

                {/* Two-column layout */}
                <div className={styles.mainContent}>
                    {/* Left Column */}
                    <div className={styles.leftColumn}>
                        {/* Basic Info Card */}
                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>📋 Thông tin cơ bản</h2>
                            
                            <label className={styles.field}>
                                <span className={styles.label}>Tiêu đề món ăn *</span>
                                <input 
                                    className={styles.input} 
                                    value={title} 
                                    onChange={(e) => setTitle(e.target.value)} 
                                    placeholder="VD: Phở bò Hà Nội, Bún chả, Gà nướng mật ong..." 
                                    required 
                                />
                                <span className={styles.helperText}>💡 Tên món nên ngắn gọn, dễ nhớ và hấp dẫn</span>
                            </label>

                            <label className={styles.field}>
                                <span className={styles.label}>Mô tả món ăn</span>
                                <textarea 
                                    className={styles.textarea} 
                                    value={description} 
                                    onChange={(e) => setDescription(e.target.value)} 
                                    placeholder="Mô tả về món ăn, nguồn gốc, đặc điểm nổi bật..." 
                                    rows={4}
                                />
                                <span className={styles.helperText}>💡 Giúp người đọc hiểu rõ hơn về món ăn của bạn</span>
                            </label>
                        </section>

                        {/* Details Card */}
                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>⚙️ Chi tiết công thức</h2>
                            
                            <div className={styles.formGrid}>
                                <label className={styles.field}>
                                    <span className={styles.label}>🌍 Quốc gia</span>
                                    <select className={styles.select} value={countryId} onChange={(e) => setCountryId(e.target.value)}>
                                        <option value="">-- Chọn quốc gia --</option>
                                        {countries.map(country => (
                                            <option key={country.id} value={country.id}>{country.name}</option>
                                        ))}
                                    </select>
                                    <div className={styles.helperText}>
                                        Không tìm thấy?{' '}
                                        <button type="button" className={styles.linkButton} onClick={() => setShowAddCountry(v => !v)}>
                                            {showAddCountry ? 'Ẩn' : 'Thêm mới'}
                                        </button>
                                    </div>
                                    {showAddCountry && (
                                        <div className={styles.addNew}>
                                            <input 
                                                className={styles.input} 
                                                placeholder="Tên quốc gia" 
                                                value={newCountryName} 
                                                onChange={(e) => setNewCountryName(e.target.value)} 
                                            />
                                            <button 
                                                type="button" 
                                                className={styles.addButton} 
                                                onClick={handleCreateCountry} 
                                                disabled={creatingCountry || !newCountryName.trim()}
                                            >
                                                {creatingCountry ? '...' : '+ Thêm'}
                                            </button>
                                            {countryError && <div className={styles.errorText}>{countryError}</div>}
                                        </div>
                                    )}
                                </label>

                                <label className={styles.field}>
                                    <span className={styles.label}>⏱️ Thời gian (phút)</span>
                                    <input 
                                        className={styles.input} 
                                        type="number" 
                                        min="0" 
                                        value={cookingTime} 
                                        onChange={(e) => setCookingTime(e.target.value)} 
                                        placeholder="VD: 30"
                                    />
                                </label>

                                <label className={styles.field}>
                                    <span className={styles.label}>👥 Khẩu phần</span>
                                    <input 
                                        className={styles.input} 
                                        type="number" 
                                        min="0" 
                                        value={servingSize} 
                                        onChange={(e) => setServingSize(e.target.value)} 
                                        placeholder="VD: 4"
                                    />
                                </label>

                                <label className={styles.field}>
                                    <span className={styles.label}>🔥 Độ khó</span>
                                    <select className={styles.select} value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}>
                                        <option value="">-- Chọn độ khó --</option>
                                        {difficultyOptions.map(opt => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        </section>

                        {/* Ingredients */}
                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>🥘 Nguyên liệu</h2>
                            <div className={styles.dynamicList}>
                                {ingredients.map((ingredient, index) => (
                                    <div key={index} className={styles.ingredientItem}>
                                        <div className={styles.itemHeader}>
                                            <strong>{index + 1}</strong>
                                            <button type="button" className={styles.removeButton} onClick={() => removeIngredient(index)} disabled={ingredients.length === 1}>Xóa</button>
                                        </div>
                                        <div className={styles.formGrid}>
                                            <input className={styles.input} placeholder="Tên *" value={ingredient.name} onChange={(e) => updateIngredient(index, 'name', e.target.value)} required />
                                            <input className={styles.input} type="number" min="0" step="0.25" placeholder="Số lượng" value={ingredient.quantity || ''} onChange={(e) => updateIngredient(index, 'quantity', e.target.value)} />
                                            <input className={styles.input} placeholder="Đơn vị (g, ml, muỗng...)" value={ingredient.unit || ''} onChange={(e) => updateIngredient(index, 'unit', e.target.value)} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button type="button" className={styles.addButton} onClick={addIngredient}>+ Thêm nguyên liệu</button>
                        </section>

                        {/* Steps */}
                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>📝 Các bước thực hiện</h2>
                            <div className={styles.dynamicList}>
                                {steps.map((step, index) => (
                                    <div key={index} className={styles.stepItem}>
                                        <div className={styles.itemHeader}>
                                            <strong>Bước {index + 1}</strong>
                                            <button type="button" className={styles.removeButton} onClick={() => removeStep(index)} disabled={steps.length === 1}>Xóa</button>
                                        </div>
                                        <div className={styles.titleTimeGrid}>
                                            <input className={styles.input} placeholder="Tiêu đề bước (VD: Chuẩn bị nguyên liệu) *" value={step.title || ''} onChange={(e) => updateStep(index, 'title', e.target.value)} required />
                                            <input className={styles.input} type="number" min="0" placeholder="Thời gian (phút)" value={step.estimatedTime ?? ''} onChange={(e) => updateStep(index, 'estimatedTime', e.target.value)} />
                                        </div>
                                        <label className={styles.field}>
                                            <span className={styles.label}>Mô tả chi tiết bước thực hiện</span>
                                            <textarea 
                                                className={styles.textarea} 
                                                placeholder="Mô tả chi tiết các bước cần làm..."
                                                value={step.description || ''} 
                                                onChange={(e) => updateStep(index, 'description', e.target.value)}
                                                rows={4}
                                            />
                                        </label>
                                        <label className={styles.field}>
                                            <span className={styles.label}>Ảnh minh họa</span>
                                            <input className={styles.fileInput} type="file" accept="image/*" multiple onChange={(e) => updateStepImages(index, e.target.files)} />
                                            {step.images && step.images.length > 0 && (
                                                <div className={styles.fileList}>
                                                    {step.images.map((file, fileIndex) => (
                                                        <span key={fileIndex} className={styles.fileTag}>
                                                            {file.name}
                                                            <button type="button" onClick={() => removeStepImage(index, fileIndex)}>×</button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </label>
                                    </div>
                                ))}
                            </div>
                            <button type="button" className={styles.addButton} onClick={addStep}>+ Thêm bước</button>
                        </section>
                    </div>

                    {/* Right Column - Media */}
                    <div className={styles.rightColumn}>
                        {/* Categories & Tags */}
                        <div className={styles.categoryTagColumn}>

                            <section className={styles.card}>
                                <h2 className={styles.cardTitle}>📂 Danh mục</h2>

                                {categories.length > 0 && (
                                    <div className={`${styles.checkboxGrid} ${styles.checkboxGridScrollable}`}>
                                        {categories.map(category => (
                                            <label key={category.id} className={styles.checkboxItem}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedCategories.includes(category.id)}
                                                    onChange={() => handleCategoryToggle(category.id)}
                                                />
                                                <span>{category.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                <div className={styles.field}>
                                    <span className={styles.label}>Thêm danh mục (tùy chọn)</span>
                                    <input
                                        className={styles.input}
                                        placeholder="Thêm danh mục mới"
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        onKeyDown={handleCategoryKeyDown}
                                    />
                                    <div className={styles.buttonGroup}>
                                        <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            onClick={handleCreateCategory}
                                            disabled={creatingCategory || !newCategoryName.trim()}
                                        >
                                            + Thêm danh mục
                                        </button>
                                        {selectedCategoryChips.length > 0 && (
                                            <button
                                                type="button"
                                                className={styles.removeButton}
                                                onClick={() => {
                                                    selectedCategoryChips.forEach(category => {
                                                        handleRemoveCreatedCategory(category.id);
                                                    });
                                                }}
                                            >
                                                Xóa tất cả
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {categoryError && <div className={styles.errorText}>{categoryError}</div>}

                                {selectedCategoryChips.length > 0 && (
                                    <div className={styles.fileList}>
                                        {selectedCategoryChips.map(category => (
                                            <span key={category.id} className={styles.fileTag}>
                                                {category.name}
                                                <button type="button" onClick={() => handleRemoveCreatedCategory(category.id)}>×</button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className={styles.card}>
                                <h2 className={styles.cardTitle}>🏷️ Tag</h2>

                                {availableTags.length > 0 && (
                                    <div className={styles.checkboxGrid}>
                                        {availableTags.map(t => (
                                            <label key={t.id} className={styles.checkboxItem}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedTagNames.includes(t.name)}
                                                    onChange={() => handleTagToggle(t.name)}
                                                />
                                                <span>{t.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                <div className={styles.field}>
                                    <span className={styles.label}>Thêm tag (tùy chọn)</span>
                                    <input
                                        className={`${styles.input} ${styles.tagInput}`}
                                        placeholder="Nhập tag"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleTagKeyDown}
                                        onBlur={commitTag}
                                    />
                                    <div className={styles.buttonGroup}>
                                        <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            onClick={commitTag}
                                            disabled={!tagInput.trim()}
                                        >
                                            + Thêm tag
                                        </button>
                                        {tags.length > 0 && (
                                            <button
                                                type="button"
                                                className={styles.removeButton}
                                                onClick={() => setTags([])}
                                            >
                                                Xóa tất cả
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {tags.length > 0 && (
                                    <div className={styles.checkboxGrid}>
                                        {tags.map(tag => (
                                            <span key={tag} className={styles.checkboxItem}>
                                                #{tag}
                                                <button
                                                    type="button"
                                                    className={styles.removeButton}
                                                    onClick={() => handleRemoveTagChip(tag)}
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>

                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>🖼️ Ảnh đại diện *</h2>
                            <div className={styles.imageUpload} onClick={handleThumbnailClick}>

                                {thumbnail ? (
                                    <div className={styles.imagePrev}>
                                        <img src={URL.createObjectURL(thumbnail)} alt="Preview" />
                                        <button
                                            type="button"
                                            className={styles.removeImgBtn}
                                            onClick={(e) => { e.stopPropagation(); setThumbnail(null); }}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ) : (
                                    <div className={styles.imagePlaceholder}>
                                        <div className={styles.cameraIcon}>📷</div>
                                        <p>Chưa chọn ảnh</p>

                                    </div>
                                )}
                            </div>
                            <input 
                                className={styles.fileInput} 
                                type="file" 
                                accept="image/*" 
                                ref={thumbnailInputRef}
                                onChange={(e) => setThumbnail(e.target.files?.[0] || null)} 
                            />
                            <span className={styles.helperText}>💡 Tỷ lệ 4:3 hiển thị đẹp nhất. JPG/PNG dưới 5MB</span>
                        </section>

                        <section className={styles.card}>
                            <h2 className={styles.cardTitle}>📷 Thêm ảnh và video</h2>
                            
                            <div className={styles.field}>
                                <input 
                                    className={styles.fileInput} 
                                    type="file" 
                                    accept="image/*,video/*" 
                                    multiple 
                                    onChange={(e) => {
                                        const files = e.target.files ? Array.from(e.target.files) : [];
                                        if (!files.length) return;
                                        
                                        const imageFiles = files.filter(file => file.type.startsWith('image/'));
                                        const videoFiles = files.filter(file => file.type.startsWith('video/'));
                                        
                                        if (imageFiles.length > 0) {
                                            setImages(prev => [...prev, ...imageFiles]);
                                        }
                                        if (videoFiles.length > 0) {
                                            setVideos(prev => [...prev, ...videoFiles]);
                                        }
                                        e.target.value = '';
                                    }}
                                />
                                
                                {(images.length > 0 || videos.length > 0) && (
                                    <div className={styles.fileList}>
                                        {images.map((file, idx) => (
                                            <span key={`img-${idx}`} className={styles.fileTag}>
                                                📷 {file.name}
                                                <button type="button" onClick={() => removeAttachment(setImages, idx)}>×</button>
                                            </span>
                                        ))}
                                        {videos.map((file, idx) => (
                                            <span key={`vid-${idx}`} className={styles.fileTag}>
                                                🎥 {file.name}
                                                <button type="button" onClick={() => removeAttachment(setVideos, idx)}>×</button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <span className={styles.helperText}>💡 Có thể chọn nhiều ảnh và video cùng lúc. Hỗ trợ định dạng JPG, PNG, MP4, AVI, MOV</span>
                            </div>
                        </section>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default CreateRecipe;