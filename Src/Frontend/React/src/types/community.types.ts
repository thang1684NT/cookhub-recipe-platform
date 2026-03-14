export type UserLevel = 'NEW' | 'VERIFIED' | 'TRUSTED' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface CommunityUser {
    id: number;
    username: string;
    fullName: string;
    level: UserLevel;
    trustScore: number;
    recipesCount: number;
    followersCount: number;
    bio?: string;
    avatarUrl?: string;
    isFollowing?: boolean;
    roleId?: number;
    roleName?: string;
}

export interface CommunityUserResponse {
    items?: CommunityUser[];
    data?: CommunityUser[];
    total?: number;
    page?: number;
    pageSize?: number;
}
