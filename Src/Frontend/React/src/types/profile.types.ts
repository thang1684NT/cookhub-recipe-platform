export interface UserProfile {
    id: number;
    username: string;
    email: string;
    roleId?: number;
    roleName?: string;
    fullName?: string;
    avatarUrl?: string;
    gender?: string;
    dateOfBirth?: string;
    bio?: string;
    level?: string;
    trustScore?: number;
    status?: string;
    recipesCount?: number;
    followersCount?: number;
    followingCount?: number;
    likesCount?: number;
    isFollowing?: boolean;
    createdAt?: string;
}

export interface RecipeSummary {
    id: number;
    title: string;
    description?: string;
    thumbnailUrl?: string;
    authorName?: string;
    countryName?: string;
    difficulty?: string;
    cookingTime?: number;
    servingSize?: number;
    favoriteCount?: number;
    commentsCount?: number;
    ratingCount?: number;
    averageRating?: number;
    status?: string;
    createdAt?: string;
    isFavorited?: boolean;
    rejectionReason?: string;
}

export interface RecipeListResponse {
    recipes: RecipeSummary[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
}

export interface FavoritesResponse {
    recipes: RecipeSummary[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
