export interface RatingSummary {
    averageScore: number;
    totalRatings: number;
    starDistribution: Record<number, number>;
}

export interface RatingResponse {
    id: number;
    userId: number;
    username: string;
    avatarUrl?: string | null;
    score: number;
    review?: string | null;
    createdAt: string;
    updatedAt?: string | null;
}

export interface RateRecipeInput {
    recipeId: number;
    score: number;
    review?: string;
}
