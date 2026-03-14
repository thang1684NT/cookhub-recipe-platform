export interface Category {
    id: number;
    name: string;
    description?: string;
    recipesCount?: number;
}

export interface Country {
    id: number;
    name: string;
    code?: string;
}

export interface Tag {
    id: number;
    name: string;
}

export interface IngredientInput {
    name: string;
    quantity?: string;
    unit?: string;
}

export interface StepInput {
    title?: string;
    description?: string;
    estimatedTime?: number;
    images?: File[];
    existingImages?: StepImageResponse[];
}

export interface CreateRecipeInput {
    title: string;
    description?: string;
    countryId?: number;
    cookingTime?: number;
    servingSize?: number;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
    categoryIds: number[];
    tagNames: string[];
    ingredients: IngredientInput[];
    steps: StepInput[];
    thumbnail?: File | null;
    images: File[];
    videos: File[];
    removedImageIds?: number[];
    removedVideoIds?: number[];
    removedStepImageIds?: {stepIndex: number, imageIds: number[]}[];
}

export interface RecipeResponse {
    id: number;
    title: string;
    description?: string | null;
    thumbnailUrl?: string | null;
    authorId: number;
    authorName?: string | null;
    countryId?: number | null;
    countryName?: string | null;
    cookingTime?: number | null;
    servingSize?: number | null;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | null | string;
    status: string;
    createdAt?: string | null;
    updatedAt?: string | null;
    approvedAt?: string | null;
    categories?: { id: number; name: string }[];
    tags?: { id: number; name: string }[];
    ingredients?: IngredientResponse[];
    steps?: StepResponse[];
    images?: ImageResponse[];
    videos?: VideoResponse[];
}

export interface IngredientResponse {
    id: number;
    name: string;
    quantity?: string | null;
    unit?: string | null;
    displayOrder?: number | null;
}

export interface StepResponse {
    id: number;
    stepNumber: number;
    title?: string | null;
    description?: string | null;
    estimatedTime?: number | null;
    images?: StepImageResponse[];
}

export interface StepImageResponse {
    id: number;
    imageUrl: string;
    caption?: string | null;
    displayOrder?: number | null;
}

export interface ImageResponse {
    id: number;
    imageUrl: string;
    isCover: boolean;
    displayOrder?: number | null;
}

export interface VideoResponse {
    id: number;
    videoUrl: string;
    description?: string | null;
}
