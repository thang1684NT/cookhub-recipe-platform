# 🍳 CookHub - React TypeScript Conversion

## ✅ Hoàn Thành

### Sidebar Component
- **✅ User Info Display**: Lấy `fullName` và `email` từ API `/api/users/me`
- **✅ Dynamic Avatar**: Hiển thị initials của người dùng
- **✅ User Menu Dropdown**: Profile, Settings, Logout
- **✅ Navigation Menu**: 4 sections với active state
- **✅ Notification Badge**: Hiển thị số thông báo chưa đọc
- **✅ Responsive**: 260px (desktop) → 80px (mobile)
- **✅ Styling**: 100% match với CSS bạn cung cấp

### Home Page
- **✅ Recipe Grid**: Responsive layout (280px+ per card)
- **✅ Filters**: Search, Country, Difficulty, Category, Tags
- **✅ API Integration**: Fetch recipes từ `/api/recipes`
- **✅ Like/Favorite**: Toggle via `/api/favorites/{id}`
- **✅ Pagination**: Page buttons + "Load More"
- **✅ Loading States**: Show/hide khi tải dữ liệu
- **✅ Error Handling**: Fallback khi API failed

## 🚀 Chạy Dự Án

```bash
# Development
npm run dev
# Truy cập: http://localhost:5174

# Build Production
npm run build

# Preview Production
npm run preview
```

## 📁 Cấu Trúc Dự Án

```
src/
├── pages/
│   ├── Login.tsx          # Đăng nhập
│   └── Home.tsx           # Trang chủ
├── components/
│   └── Sidebar.tsx        # Sidebar menu
├── router/
│   └── AppRouter.tsx      # SPA router
├── services/
│   └── apiClient.ts       # API client + auth
├── utils/
│   └── cookieManager.ts
├── styles/
│   ├── Login.css
│   ├── Home.css
│   └── Sidebar.css
└── types/
    └── auth.types.ts
```

## 🔑 Thông Tin Quan Trọng

### User Display
- **fullName**: Lấy từ `result.data.fullName` (API response)
- **username**: Lấy từ `result.data.username`
- **email**: Hiển thị trong user-username field
- **Fallback**: Nếu API failed, sử dụng "Người dùng" / "user@example.com"

### API Endpoints
- `GET /api/users/me` - Lấy thông tin user
- `GET /api/recipes` - Danh sách công thức
- `POST /api/favorites/{id}` - Thêm yêu thích
- `DELETE /api/favorites/{id}` - Xóa yêu thích
- `GET /api/categories` - Danh sách danh mục

### Token Storage
- **accessToken**: localStorage (ngắn hạn)
- **refreshToken**: cookies (dài hạn)
- **Auto-refresh**: 401 → refresh token → retry

## 🎨 Styling

- **Colors**: Sử dụng CSS variables (--primary, --neutral-*, etc.)
- **Sidebar**: 260px width, fixed position, z-index: 1000
- **Main Content**: margin-left: 260px (match sidebar width)
- **Responsive**: Mobile breakpoints at 768px và 640px

## 📝 Các Pages Sắp Tới

Có thể tạo các pages này bằng cùng pattern:
1. `categories.tsx` - Danh mục công thức
2. `my-recipes.tsx` - Công thức của tôi
3. `create-recipe.tsx` - Tạo công thức mới
4. `community.tsx` - Cộng đồng người dùng
5. `favorites.tsx` - Công thức yêu thích
6. `notifications.tsx` - Thông báo
7. `settings.tsx` - Cài đặt tài khoản
8. `profile.tsx` - Hồ sơ người dùng

## 🐛 Troubleshooting

### Sidebar không hiển thị user info
- Kiểm tra API response từ `/api/users/me`
- Xem console browser để debug logs
- Fallback sẽ hiển thị "Người dùng" nếu API failed

### Recipe không tải
- Kiểm tra `/api/recipes` endpoint
- Xem Network tab trong DevTools
- Kiểm tra authentication token

### Port 5174 đã sử dụng
- Vite sẽ tự chọn port khác
- Hoặc: `npm run dev -- --port 3000`

## 📞 Notes
- Tất cả component sử dụng TypeScript strict mode
- CSS sử dụng CSS Modules concept
- API calls qua `apiClient` singleton
- Authentication tự động check trước render
