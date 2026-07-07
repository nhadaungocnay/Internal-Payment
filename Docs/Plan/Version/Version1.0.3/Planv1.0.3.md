# Phân tích Chi tiết Module 2: Visual Workflow Builder (Version 1.0.3)

Kế thừa kiến trúc xuất sắc từ mã nguồn V3/V4, Module này sẽ phân tách rạch ròi giữa Master Data (Dữ liệu nền) và Graph Data (Dữ liệu Đồ họa vẽ sơ đồ).

## 1. Thiết kế Database (TypeORM)
- **`Workflow`**: Lưu danh mục Quy trình (Vd: Thanh toán Nội bộ).
  - `id` (uuid, PK)
  - `code` (varchar), `name` (nvarchar)
- **`WorkflowStatus`**: Master Data của trạng thái.
  - `id` (uuid, PK)
  - `code` (varchar), `name` (nvarchar)
- **`WorkflowNode`**: Dữ liệu Đồ họa (Node) nằm trên màn hình kéo thả.
  - `id` (uuid, PK)
  - `workflow` (ManyToOne -> Workflow)
  - `status` (ManyToOne -> WorkflowStatus)
  - `positionX` (float), `positionY` (float)
- **`Transition`**: Đường nối (Edge) giữa 2 Node.
  - `id` (uuid, PK)
  - `workflow` (ManyToOne -> Workflow)
  - `fromNode` (ManyToOne -> WorkflowNode)
  - `toNode` (ManyToOne -> WorkflowNode)
  - `actionName` (nvarchar)
- **`TransitionFunction`**: (Tái sử dụng) Lưu các Rule gắn vào Transition.

## 2. Thiết kế Backend (NestJS)
- **Workflow API**: 
  - `GET /workflow/:id/graph`: Trả về toàn bộ danh sách Nodes và Edges của một Workflow để dựng lên sơ đồ React Flow.
  - `PUT /workflow/:id/graph`: Nhận JSON payload (gồm mảng `nodes` và `edges`) từ Frontend, bắt đầu Transaction:
    - Xóa các Node/Edge không còn tồn tại trên bản đồ.
    - Update vị trí (positionX, positionY) cho các Node hiện hữu.
    - Thêm Node/Edge mới.

## 3. Thiết kế Frontend (Next.js + React Flow)
- **Cài đặt thư viện**: `reactflow` (hoặc `@xyflow/react` bản mới nhất).
- **Trang `/admin/workflow-builder`**:
  - Tích hợp `<ReactFlow>` canvas.
  - Cột bên trái liệt kê các Status (dạng Draggable). Thả vào Canvas sẽ sinh ra một Node mới.
  - Nối dây giữa 2 Node tạo ra Edge.
  - Khi click vào dây nối (Edge), trượt ra thanh **Transition Drawer** ở bên phải:
    - Hiển thị Action Name (Tên nút bấm phê duyệt).
    - Hiển thị danh sách Condition / Validator lấy từ Module 1.
  - Nút "Save Graph" ở góc trên cùng gọi API `PUT /workflow/:id/graph`.
