# Workflow: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Components)

## 1. Cấu trúc Component Frontend
```
frontend/src/
├── app/[locale]/(modules)/workflow/
│   ├── page.tsx                    # Quản lý danh sách các Quy trình Workflow
│   └── designer/[id]/page.tsx      # Trình thiết kế Sơ đồ Luồng trực quan (Visual Designer)
├── components/workflow/
│   ├── WorkflowStatusTag.tsx       # Tag hiển thị trạng thái màu động (DRAFT, PENDING, APPROVED...)
│   ├── WorkflowProcessModal.tsx    # Modal hiển thị sơ đồ tiến trình duyệt của đơn
│   ├── WorkflowTimeline.tsx        # Dòng thời gian lịch sử các bước duyệt & ghi chú
│   └── DynamicActionButtons.tsx    # Cụm nút bấm duyệt động (Render theo quyền của User)
```

---

## 2. Bố cục Giao diện Trọng điểm (Key Wireframes)

### 2.1 Trình Thiết kế Luồng Trực quan (Visual Workflow Designer)
```
+-----------------------------------------------------------------------------------------------+
| Header: Thiết kế Quy trình: Duyệt Thanh Toán Hợp Đồng          [ + Thêm Bước ]  [ Lưu Sơ Đồ ] |
+-----------------------------------------------------------------------------------------------+
| [ Canvas Kéo Thả Sơ Đồ Node & Edge ]:                                                         |
|                                                                                               |
|   (Bản nháp) ===[ Gửi duyệt ]===> (Kế toán kiểm tra) ===[ Kế toán duyệt ]===> (CFO Duyệt)    |
|                                         |                                           |         |
|                                   [ Từ chối ]                                 [ Duyệt Chi ]   |
|                                         v                                           v         |
|                                    (Đã Từ Chối)                                (Đã Duyệt)     |
+-----------------------------------------------------------------------------------------------+
| Panel Cấu hình Node/Edge bên phải:                                                            |
| - Tên hành động: Phê duyệt                                                                    |
| - Quyền yêu cầu: ROLE_CFO                                                                     |
| - Action Executors: [ budget-commit.executor v ], [ fire-event.executor v ]                   |
+-----------------------------------------------------------------------------------------------+
```

### 2.2 Modal Lịch sử Duyệt & Dòng thời gian (`WorkflowTimeline`)
- Hiển thị từng bước: Ai duyệt $\rightarrow$ Thời gian duyệt $\rightarrow$ Ý kiến phản hồi $\rightarrow$ Snapshot số tiền đã duyệt.

---

## 3. Trải nghiệm Tương tác (UX Highlights)
- **Zero-Hardcoding Dynamic Actions:** Giao diện trên các màn hình Payment, Advance, Request hoàn toàn không hardcode nút duyệt. Component `DynamicActionButtons` tự động gọi API `GET /actions` để chỉ hiển thị các nút mà người dùng đó được phép bấm theo đúng vị trí của họ trong ma trận duyệt.
