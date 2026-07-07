# Chi tiết Công việc Module 2 (Task List v1.0.3)

## [ ] Phase 1: Database Schema Overhaul
- [ ] Xóa/Sửa các Entity Workflow cũ.
- [ ] Tạo mới: `Workflow.entity.ts`, `WorkflowNode.entity.ts`.
- [ ] Sửa `WorkflowStatus.entity.ts`, `Transition.entity.ts` cho đúng quan hệ.
- [ ] Update `app.module.ts`.

## [ ] Phase 2: Graph API (Backend)
- [ ] Cài đặt module `WorkflowModule`, `WorkflowController`, `WorkflowService`.
- [ ] Tạo API `GET /api/workflow/:id/graph`.
- [ ] Tạo API `PUT /api/workflow/:id/graph` (Transaction xử lý Node & Edge).
- [ ] Tạo API lấy danh sách Master Data (`WorkflowStatus`).

## [ ] Phase 3: Visual Builder UI (Frontend)
- [ ] Cài đặt `@xyflow/react` (reactflow bản mới).
- [ ] Tạo trang `/admin/workflow-builder`.
- [ ] Thiết kế tính năng Drag & Drop (thả Status thành Node).
- [ ] Thiết kế tính năng Connect (nối dây thành Edge).
- [ ] Tích hợp API Save Graph.

## [ ] Phase 4: Transition Drawer
- [ ] UI Drawer trượt từ bên phải.
- [ ] Cấu hình Tên Action.
- [ ] (Tương lai) Tích hợp chọn Condition/Validator từ Rule Registry.
