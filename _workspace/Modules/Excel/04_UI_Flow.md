# ${meta.name}: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow)

## 1. Bản đồ Cấu trúc Giao diện (Frontend View Map)
- **Thư mục Frontend:** `frontend/src/app/[locale]/(modules)/${modKey}/` (hoặc view liên kết)
- **Cấu trúc Component:**
  - `${folderName}List.tsx`: Màn hình danh sách kèm Filter, Search, Pagination.
  - `${folderName}DetailModal.tsx`: Modal / Drawer xem thông tin chi tiết.
  - `${folderName}CreateForm.tsx`: Form tạo mới hoặc cập nhật.

## 2. Quản lý State Frontend
- **Zustand Store / React Query:** Quản lý state bộ lọc, cache danh sách dữ liệu và tự động làm mới (cache invalidation) khi có thao tác Create/Update/Delete.
