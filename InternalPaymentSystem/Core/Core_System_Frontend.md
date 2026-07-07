# CORE SYSTEM - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/
  ├── app/
  │   ├── (auth)/
  │   │   ├── login/page.tsx           # Page đăng nhập
  │   ├── (dashboard)/
  │   │   ├── admin/
  │   │   │   ├── menus/page.tsx       # Kéo thả Menu
  │   │   │   ├── configs/page.tsx     # Bảng cấu hình
  │   │   │   └── audit-logs/page.tsx  # Nhật ký hệ thống
  ├── components/
  │   ├── layout/
  │   │   ├── DynamicSidebar.tsx       # Component render Menu
  │   │   ├── TopHeader.tsx            # Thông báo & User menu
  │   ├── shared/
  │   │   ├── FileUploadDropzone.tsx   # Component upload file tái sử dụng
  │   │   ├── NotificationBell.tsx     # Rung chuông khi có WS event
  └── store/
      ├── useAuthStore.ts              # Zustand lưu Token & Profile
      └── useMenuStore.ts              # Zustand lưu cấu trúc Menu
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. Zustand Global State (Auth & Menu)
Quản lý trạng thái đăng nhập và Menu chung cho toàn App.
```typescript
// useAuthStore.ts
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  token: null,
  login: (userData, token) => {
    localStorage.setItem('token', token);
    set({ user: userData, token });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  }
}));

// useMenuStore.ts
export const useMenuStore = create<MenuState>()((set) => ({
  menus: [],
  isLoading: false,
  fetchMenus: async () => {
    set({ isLoading: true });
    const res = await api.get('/system/menus'); // Đã gài token ở Interceptor
    set({ menus: res.data, isLoading: false });
  }
}));
```

### 2.2. Axios Interceptor (Gắn JWT & Xử lý 401)
Đảm bảo mọi API gửi đi đều có Token.
```typescript
// apiClient.ts
const api = axios.create({ baseURL: '/api/v1' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      // Hết hạn Token -> Xóa store -> Bắn về trang Login
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

### 2.3. DynamicSidebar Component
```tsx
export function DynamicSidebar() {
  const { menus, isLoading, fetchMenus } = useMenuStore();
  const pathname = usePathname();

  useEffect(() => {
    fetchMenus();
  }, []);

  if (isLoading) return <SidebarSkeleton />;

  return (
    <aside className="sidebar">
      <div className="logo">Internal Payment</div>
      <nav className="menu-tree">
        {menus.map((item) => (
          <MenuItem 
            key={item.id} 
            item={item} 
            isActive={pathname.startsWith(item.routePath)} 
          />
        ))}
      </nav>
    </aside>
  );
}
```

### 2.4. FileUploadDropzone Component
Sử dụng react-dropzone. Upload ngay khi thả file. Trả ID về cho Form cha.
```tsx
export function FileUploadDropzone({ onUploadComplete }: Props) {
  const onDrop = async (acceptedFiles: File[]) => {
    const formData = new FormData();
    acceptedFiles.forEach(file => formData.append('files', file));
    
    // Call API -> backend lưu file -> Trả về mảng { id, fileName }
    const res = await api.post('/storage/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    // Bắn ID file ra ngoài form cha (VD: Tờ trình)
    onUploadComplete(res.data.map(f => f.id));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  return (
    <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
      <input {...getInputProps()} />
      <p>Kéo thả file vào đây, hoặc click để chọn file</p>
    </div>
  );
}
```

---

## 3. RỦI RO FRONTEND
1. 🔴 **SSR (Server-Side Rendering) với Token:** Zustand lưu trong localStorage chỉ chạy được ở Client (CSR). Nếu dùng Next.js App Router Server Components, Token phải được lưu ở **Cookies**. **Khắc phục:** Đổi cơ chế lưu token sang HTTPOnly Cookies.
2. ⚠️ **Bảo mật File Download:** Nếu API download dạng `GET /files/:id`, trình duyệt mở tab mới có thể dính lỗi Authentication (Nếu dùng Bearer Header). **Khắc phục:** Dùng Cookie Token hoặc sinh Pre-signed URL (Có hạn 5 phút).
3. ⚠️ **Lỗi Hydration Mismatch:** Next.js render HTML ở Server (chưa có Menu) nhưng Client (Zustand) lại có Menu. **Khắc phục:** Phải xử lý logic mounted component trước khi render Menu.
