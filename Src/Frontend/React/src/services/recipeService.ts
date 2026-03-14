import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/auth.types';
import type { Category, Country, CreateRecipeInput, IngredientInput, StepInput, Tag, RecipeResponse } from '../types/recipe.types';
import type { RecipeListResponse } from '../types/profile.types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7060';

const serializeIngredients = (ingredients: IngredientInput[]) => ingredients
    .filter(ing => ing.name.trim())
    .map(ing => ({
        name: ing.name.trim(),
        quantity: ing.quantity?.trim() || null,
        unit: ing.unit?.trim() || null
    }));

const serializeSteps = (steps: StepInput[]) => steps
    .filter(step => (step.title?.trim() || step.description?.trim()))
    .map(step => ({
        title: step.title?.trim() || null,
        description: step.description?.trim() || null,
        estimatedTime: step.estimatedTime ? Number(step.estimatedTime) : null
    }));

const buildRecipeFormData = (payload: CreateRecipeInput) => {
    const formData = new FormData();

    formData.append('Title', payload.title.trim());
    if (payload.description) formData.append('Description', payload.description.trim());
    if (payload.countryId) formData.append('CountryId', String(payload.countryId));
    if (payload.cookingTime) formData.append('CookingTime', String(payload.cookingTime));
    if (payload.servingSize) formData.append('ServingSize', String(payload.servingSize));
    if (payload.difficulty) formData.append('Difficulty', payload.difficulty);

    payload.categoryIds.forEach(id => formData.append('CategoryIds', String(id)));
    payload.tagNames
        .filter(Boolean)
        .forEach(tag => formData.append('TagNames', tag));

    const ingredientsJson = JSON.stringify(serializeIngredients(payload.ingredients));
    formData.append('Ingredients', ingredientsJson);

    const stepsJson = JSON.stringify(serializeSteps(payload.steps));
    formData.append('Steps', stepsJson);

    payload.steps.forEach((step, index) => {
        step.images?.forEach(file => {
            formData.append(`StepImages_${index}`, file);
        });
    });

    if (payload.thumbnail) {
        formData.append('Thumbnail', payload.thumbnail);
    }

    payload.images.forEach(file => formData.append('Images', file));
    payload.videos.forEach(file => formData.append('Videos', file));

    // Handle removed media IDs for edit functionality
    if (payload.removedImageIds && payload.removedImageIds.length > 0) {
        payload.removedImageIds.forEach(id => formData.append('RemovedImageIds', String(id)));
    }
    if (payload.removedVideoIds && payload.removedVideoIds.length > 0) {
        payload.removedVideoIds.forEach(id => formData.append('RemovedVideoIds', String(id)));
    }
    if (payload.removedStepImageIds && payload.removedStepImageIds.length > 0) {
        payload.removedStepImageIds.forEach(stepRemoved => {
            stepRemoved.imageIds.forEach(imageId => {
                formData.append('RemovedStepImageIds', JSON.stringify({
                    stepIndex: stepRemoved.stepIndex,
                    imageId: imageId
                }));
            });
        });
    }

    return formData;
};

export const getCategories = async (): Promise<Category[]> => {
    const response = await apiClient.get<Category[]>('/api/categories');
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh mục.');
    }
    return response.data;
};

export const createCategory = async (payload: { name: string; description?: string }): Promise<Category> => {
    // Backend returns ApiResponse<CategoryResponse>; apiClient returns { status, data }
    const response = await apiClient.post<any>('/api/categories', payload);
    const ok = response.status === 200 || response.status === 201;
    if (!ok || !response.data) {
        throw new Error(response.message || 'Không thể tạo danh mục.');
    }
    // Handle both shapes: data is CategoryResponse OR whole ApiResponse<CategoryResponse>
    const maybeWrapped = response.data as any;
    const cat = (maybeWrapped && maybeWrapped.id !== undefined)
        ? maybeWrapped
        : (maybeWrapped && maybeWrapped.data && maybeWrapped.data.id !== undefined)
            ? maybeWrapped.data
            : null;
    if (!cat) {
        throw new Error('Phản hồi tạo danh mục không hợp lệ.');
    }
    // Normalize property name if server uses recipeCount instead of recipesCount
    const normalized: Category = {
        id: cat.id,
        name: cat.name,
        description: cat.description,
        recipesCount: cat.recipesCount ?? cat.recipeCount
    };
    return normalized;
};

export const getCountries = async (): Promise<Country[]> => {
    const response = await apiClient.get<Country[]>('/api/countries');
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải quốc gia.');
    }
    return response.data;
};

export const createCountry = async (payload: { name: string; code?: string }): Promise<Country> => {
    const response = await apiClient.post<any>('/api/countries', payload);
    const ok = response.status === 200 || response.status === 201;
    if (!ok || !response.data) {
        throw new Error(response.message || 'Không thể tạo quốc gia.');
    }
    const maybeWrapped = response.data as any;
    const obj = (maybeWrapped && maybeWrapped.id !== undefined)
        ? maybeWrapped
        : (maybeWrapped && maybeWrapped.data && maybeWrapped.data.id !== undefined)
            ? maybeWrapped.data
            : null;
    if (!obj) {
        throw new Error('Phản hồi tạo quốc gia không hợp lệ.');
    }
    const normalized: Country = {
        id: obj.id,
        name: obj.name,
        code: obj.code
    };
    return normalized;
};

export const getTags = async (): Promise<Tag[]> => {
    const response = await apiClient.get<Tag[]>('/api/tags');
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải tag.');
    }
    return response.data;
};

export const createRecipe = async (payload: CreateRecipeInput): Promise<ApiResponse<any>> => {
    const formData = buildRecipeFormData(payload);
    return apiClient.postForm('/api/recipes', formData);
};

export const updateRecipe = async (recipeId: number, payload: CreateRecipeInput): Promise<ApiResponse<any>> => {
    const formData = buildRecipeFormData(payload);
    return apiClient.putForm(`/api/recipes/${recipeId}`, formData);
};

export const getMyRecipesList = async (options: { status?: string; page?: number; pageSize?: number } = {}): Promise<RecipeListResponse> => {
    const params = new URLSearchParams();
    if (options.status) params.append('status', options.status);
    params.append('pageNumber', String(options.page ?? 1));
    params.append('pageSize', String(options.pageSize ?? 12));

    const response = await apiClient.get<RecipeListResponse>(`/api/recipes/my-recipes?${params.toString()}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải danh sách công thức.');
    }
    return response.data;
};

export const submitRecipeForApproval = async (recipeId: number): Promise<void> => {
    const response = await apiClient.post(`/api/recipes/${recipeId}/submit`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể gửi công thức để xét duyệt.');
    }
};

export const getRecipeById = async (recipeId: number): Promise<RecipeResponse> => {
    const response = await apiClient.get<RecipeResponse>(`/api/recipes/${recipeId}`);
    if (response.status !== 200 || !response.data) {
        throw new Error(response.message || 'Không thể tải chi tiết công thức.');
    }
    const data = response.data;
    return {
        ...data,
        thumbnailUrl: data.thumbnailUrl ? `${API_BASE_URL}${data.thumbnailUrl}` : data.thumbnailUrl,
        steps: data.steps?.map(step => ({
            ...step,
            images: step.images?.map(image => ({
                ...image,
                imageUrl: image.imageUrl ? `${API_BASE_URL}${image.imageUrl}` : image.imageUrl
            }))
        })),
        images: data.images?.map(image => ({
            ...image,
            imageUrl: image.imageUrl ? `${API_BASE_URL}${image.imageUrl}` : image.imageUrl
        })),
        videos: data.videos?.map(video => ({
            ...video,
            videoUrl: video.videoUrl ? `${API_BASE_URL}${video.videoUrl}` : video.videoUrl
        }))
    };
};

export const deleteRecipe = async (recipeId: number): Promise<void> => {
    const response = await apiClient.delete(`/api/recipes/${recipeId}`);
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể xóa công thức.');
    }
};

export const hideRecipe = async (recipeId: number): Promise<void> => {
    const response = await apiClient.post(`/api/recipes/${recipeId}/hide`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể ẩn công thức.');
    }
};

export const unhideRecipe = async (recipeId: number): Promise<void> => {
    const response = await apiClient.post(`/api/recipes/${recipeId}/unhide`, {});
    if (response.status !== 200) {
        throw new Error(response.message || 'Không thể hiện công thức.');
    }
};
