---
name: plan-epic-new
description: Điều phối buổi Hội chẩn Đồng thiết kế 4 Tầng cho Module Lớn (Epic), tự động khởi tạo Hồ sơ Module tại _workspace/Modules/[ModuleName]/ và phân rã cây Task phụ thuộc.
---

# Workflow: Master Epic Planning (/plan-epic-new, /plan-new)

Workflow này đóng vai trò là **Lead Architect & Product Owner AI**, giúp điều phối quá trình thảo luận đồng thiết kế toàn diện một Module lớn và chuẩn bị sẵn sàng cho quá trình thực thi tự hành.

---

## 🏛️ Giai đoạn 1: Hội Chẩn Đồng Thiết Kế 4 Tầng (Co-Design Workshop)
AI chủ động phỏng vấn và thảo luận với Người dùng qua 4 tầng kỹ thuật tuần tự:
1. **Tầng 1: Yêu cầu Nghiệp vụ (BRD & User Flows):** Ai dùng? Luồng duyệt đi qua những ai? Quy tắc tính toán & validate cốt lõi? Các trường hợp lỗi?
2. **Tầng 2: Thiết kế Cơ sở Dữ liệu (DB Schema):** Bảng chính, bảng chi tiết, các cột quan trọng, kiểu dữ liệu, quan hệ 1-N / N-N, ràng buộc khóa ngoại (FK) và Index.
3. **Tầng 3: Kiến trúc & Hợp đồng API (API Contracts):** Danh sách Endpoints (POST/GET/PATCH), DTOs, cấu trúc Response chuẩn và Tương tác chéo (Cross-Module Integration: gọi Workflow, Budget, Auth).
4. **Tầng 4: Logic Xử lý & Giao diện UI (Logic & UI):** Xử lý Database Transaction, Idempotency, Cây component UI, Bố cục Wireframe, Zustand Store state.

---

## 📁 Giai đoạn 2: Kết tinh Hồ Sơ Module (Module Dossier Creation)
Khi hai bên đã thống nhất xong 4 tầng:
1. Tạo thư mục: `_workspace/Modules/[ModuleName]/`
2. Nhân bản và điền thông tin chi tiết vào bộ 5 file đặc tả:
   - `00_BRD.md`: Nghiệp vụ từ thảo luận tầng 1.
   - `01_Architecture.md`: Kiến trúc & Cross-Module từ tầng 3 & 4.
   - `02_API_Spec.md`: Hợp đồng API & DTOs từ tầng 3.
   - `03_DB_Schema.md`: Bảng DB, ERD từ tầng 2.
   - `04_UI_Flow.md`: Component Tree, Wireframes từ tầng 4.

---

## ⚡ Giai đoạn 3: Phân Rã Kỹ Thuật & Cây Phụ Thuộc (Task DAG Decomposition)
Đọc bộ tài liệu đã kết tinh để tự động chia nhỏ thành chuỗi Task có thứ tự phụ thuộc (`blocked_by`):
- `TASK-XXX: Tạo Entity & Migration DB cho [ModuleName]` (Đọc từ `03_DB_Schema.md`)
- `TASK-YYY: Xây dựng Backend Service & API (blocked_by: [TASK-XXX])` (Đọc từ `02_API_Spec.md`)
- `TASK-ZZZ: Xây dựng Frontend UI Component & Store (blocked_by: [TASK-YYY])` (Đọc từ `04_UI_Flow.md`)
- `TASK-KKK: Viết Integration & E2E Test (blocked_by: [TASK-ZZZ])`

Nạp toàn bộ danh sách Task trên vào cột `## OPEN` của `_workspace/3-Tasks/TTNB.md`.

---

## 🚀 Giai đoạn 4: Hướng Dẫn Kế Tiếp
Báo cáo tóm tắt kế hoạch cho Người dùng và nhắc Người dùng kích hoạt lệnh **`/run-epic-new [ModuleName]`** (hoặc `/run-new`) để bắt đầu quá trình thực thi tự hành liên tục.
