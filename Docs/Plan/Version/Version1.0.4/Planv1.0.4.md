# Kế hoạch Nâng cấp UI & Tích hợp Registry (Version 1.0.4)

Bản nâng cấp này giải quyết hai vấn đề nảy sinh trong quá trình thực thi V1.0.3:
1. **Tích hợp Backend - Frontend**: Visual Workflow Builder cần lấy danh sách các Rule (Condition/Validator) từ Module 1 để gắn vào Transition.
2. **Nâng cấp Giao diện (Premium UI)**: Giao diện thuần HTML không đạt chuẩn "Wow". Cần thiết lập lại Tailwind CSS và áp dụng chuẩn thiết kế cao cấp.

## 1. Kết nối Registry Module
- **Frontend (`VisualWorkflowBuilder.tsx`)**:
  - `fetch` API `GET /registry/conditions` và `GET /registry/validators`.
  - Hiển thị Select Box trong Transition Drawer để chọn Rule.
- **Backend (`workflow.service.ts`)**:
  - Nhận danh sách Rule từ payload khi `PUT /workflow/:id/graph`.
  - Lưu vào bảng `TransitionFunction` (phân biệt bằng `functionType = 'CONDITION'` hoặc `'VALIDATOR'`).
  - Nạp lại Rule khi gọi `GET /workflow/:id/graph`.

## 2. Nâng cấp Premium UI (Tailwind CSS)
- **Lỗi hiển thị**: Next.js Pages Router không khởi chạy Tailwind do thiếu `_app.tsx` và `globals.css`.
- **Khắc phục**: 
  - Tạo `src/styles/globals.css` chứa `@tailwind base;...`
  - Tạo `src/pages/_app.tsx` nạp CSS.
- **Thiết kế**: 
  - Đổi màu nền sang Dark Theme (Deep Slate).
  - Thêm Glassmorphism (`backdrop-blur`).
  - Thêm Micro-animations (Gradient effects, hover, neon glow).
