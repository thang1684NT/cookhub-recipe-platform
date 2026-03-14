export interface ModeratorRecipeSummary {
    id: number;
    title: string;
    description?: string;
    thumbnailUrl: string;
    authorUsername: string;
    authorAvatar: string;
    categoryId?: number;
    categories?: { id?: number; name?: string }[];
    status: string;
    createdAt: string;
    likeCount: number;
    commentCount: number;
    reportCount: number;
    cookingTime?: number;
}

export interface ModeratorRecipeList {
    data: ModeratorRecipeSummary[];
    total: number;
    page: number;
    pageSize: number;
}

export interface IngredientDetail {
    id?: number;
    name: string;
    quantity?: string;
    unit?: string;
}

export interface StepDetail {
    id?: number;
    stepNumber?: number; // numeric order of the step
    title?: string;
    description?: string;
    estimatedTime?: number;
    imageUrl?: string | null;
    images?: { id?: number; imageUrl: string }[];
}

export interface ModeratorRecipeDetail {
    id: number;
    title: string;
    description?: string;
    thumbnailUrl?: string;
    authorUsername?: string;
    authorId?: number;
    authorAvatar?: string;
    countryName?: string;
    difficulty?: string;
    cookingTime?: number;
    servingSize?: number;
    ingredients?: IngredientDetail[];
    steps?: StepDetail[];
    images?: { id?: number; imageUrl: string }[];
    videos?: { id?: number; videoUrl: string }[];
    categories?: { id: number; name: string }[];
    tags?: { id: number; name: string }[];
    status?: string;
    createdAt?: string;
}
