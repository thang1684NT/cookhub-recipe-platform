import type { ComponentType } from 'react';
import Home from '../pages/Home';
import Categories from '../pages/Categories';
import MyRecipes from '../pages/MyRecipes';
import CreateRecipe from '../pages/CreateRecipe';
import EditRecipe from '../pages/EditRecipe';
import TopRecipes from '../pages/TopRecipes';
import Community from '../pages/Community';
import Favorites from '../pages/Favorites';
import Messages from '../pages/Messages';
import SmartSuggestionPage from '../pages/SmartSuggestionPage';
import RecipeDetail from '../pages/RecipeDetail';

export interface SidebarMeta {
    section: string;
    label: string;
    icon: string;
    badgeKey?: string;
}

export interface DashboardRoute {
    id: string;
    path: string; // relative to dashboard layout root
    component: ComponentType;
    showInSidebar?: boolean;
    sidebar?: SidebarMeta;
}

export const dashboardRoutes: DashboardRoute[] = [
    {
        id: 'home',
        path: 'home',
        component: Home,
        showInSidebar: true,
        sidebar: { section: 'MENU CHÍNH', label: 'Trang chủ', icon: 'fa-house' }
    },
    {
        id: 'smart-search',
        path: 'smart-search',
        component: SmartSuggestionPage,
        showInSidebar: true,
        sidebar: { section: 'MENU CHÍNH', label: 'Gợi ý thông minh', icon: 'fa-wand-magic-sparkles' }
    },
    {
        id: 'top-recipes',
        path: 'top-recipes',
        component: TopRecipes,
        showInSidebar: true,
        sidebar: { section: 'MENU CHÍNH', label: 'Top công thức', icon: 'fa-fire' }
    },
    {
        id: 'categories',
        path: 'categories',
        component: Categories,
        showInSidebar: true,
        sidebar: { section: 'MENU CHÍNH', label: 'Danh mục', icon: 'fa-folder' }
    },
    {
        id: 'my-recipes',
        path: 'recipes',
        component: MyRecipes,
        showInSidebar: true,
        sidebar: { section: 'CÔNG THỨC', label: 'Công thức của tôi', icon: 'fa-book' }
    },
    {
        id: 'create-recipe',
        path: 'create',
        component: CreateRecipe,
        showInSidebar: true,
        sidebar: { section: 'CÔNG THỨC', label: 'Tạo công thức', icon: 'fa-plus-circle' }
    },
    {
        id: 'recipe-detail',
        path: 'recipes/:id',
        component: RecipeDetail,
        showInSidebar: false
    },
    {
        id: 'edit-recipe',
        path: 'recipes/:id/edit',
        component: EditRecipe,
        showInSidebar: false
    },
    {
        id: 'community',
        path: 'community',
        component: Community,
        showInSidebar: true,
        sidebar: { section: 'CỘNG ĐỒNG', label: 'Cộng đồng', icon: 'fa-users' }
    },
    {
        id: 'favorites',
        path: 'favorites',
        component: Favorites,
        showInSidebar: true,
        sidebar: { section: 'CỘNG ĐỒNG', label: 'Yêu thích', icon: 'fa-heart' }
    },
    {
        id: 'messages',
        path: 'messages',
        component: Messages,
        showInSidebar: true,
        sidebar: { section: 'CỘNG ĐỒNG', label: 'Tin nhắn', icon: 'fa-comments' }
    },

];

type PathResolver = (routePath: string) => string;

export const resolveDashboardPath: PathResolver = (routePath) => {
    if (!routePath) return '/';
    return routePath.startsWith('/') ? routePath : `/${routePath}`;
};
