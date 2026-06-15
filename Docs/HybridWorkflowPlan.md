# Kế hoạch Xây dựng Module Hybrid Workflow (Jira-style + Nodeflow)

Mục tiêu của kế hoạch này là tách hệ thống Workflow ra thành một **Module/Microservice độc lập**. Module này vừa sở hữu sức mạnh kiểm soát của Jira (qua các Condition/Validator động), vừa tích hợp Engine tự động hóa kiểu Node-based cho các Post-Function. Toàn bộ logic được quản lý qua một "Danh mục các Quy tắc" (Rule Registry) thay vì hard-code.

---

## 1. Mở rộng Thiết kế Cơ sở Dữ liệu (Database Schema)

Để hỗ trợ việc "quản lý bằng danh mục bên ngoài" và lưu trữ script động, chúng ta cần bổ sung thêm cụm bảng **System Dictionary (Danh mục hệ thống)** và cụm bảng **Nodeflow**:

### 1.1. Cụm bảng Quản lý Danh mục (Rule Registry)
Tạo 3 bảng tương ứng: `SysConditionDictionary`, `SysValidatorDictionary`, `SysFunctionDictionary`.
- `Code` (varchar): Mã định danh duy nhất (Vd: `CHECK_ROLE`, `CHECK_BUDGET`).
- `Name` (nvarchar): Tên hiển thị trên giao diện cho User chọn.
- `ParameterSchema` (nvarchar MAX): Khai báo cấu trúc form để vẽ giao diện nhập liệu. (Vd: Nếu chọn `CHECK_ROLE` thì giao diện phải tự vẽ ra 1 cái dropdown chọn Role).
- `EvaluationScript` (nvarchar MAX): Chứa đoạn mã code kịch bản (JavaScript/Lua/SIL) mà Backend sẽ chạy.

### 1.2. Cụm bảng Node-based Workflow (Internal Node Engine)
Nếu chúng ta quyết định tự build Nodeflow thay vì dùng n8n:
- `NodeFlow`: Lưu thông tin của một biểu đồ Node (ID, Name, Trạng thái kích hoạt).
- `NodeTask`: Đại diện cho từng hộp (Box) trên giao diện (Vd: Hộp gửi Email, Hộp gọi API).
- `NodeEdge`: Đại diện cho các đường nối (Dây điện) nối giữa hộp A và hộp B.

---

## 2. Thiết kế Kiến trúc Backend (Backend Architecture)

Backend không còn code chết các nghiệp vụ thanh toán nữa, mà trở thành một **"Cỗ máy thông dịch" (Interpreter Engine)**.

### 2.1. Tích hợp Sandbox Scripting Engine (Cho Condition & Validator)
- **Công nghệ đề xuất:** Sử dụng **`isolated-vm`** (nếu dùng Node.js) hoặc **`Jint`** (nếu dùng .NET C#).
- **Cách hoạt động:**
  - Khi User bấm "Duyệt Phiếu", Backend gom toàn bộ dữ liệu của Phiếu đó thành một cục `Context`.
  - Backend đọc `EvaluationScript` từ bảng Danh mục.
  - Tống `Context` và `Script` vào Sandbox để chạy.
  - Nhận về `True/False` (kèm ErrorMessage). Việc dùng Sandbox giúp tránh việc Admin viết script chứa mã độc làm sập Server.

### 2.2. Xây dựng Nodeflow Executor (Cho Post-Function)
- **Cách hoạt động:** Khi Transition đã thỏa mãn hết Validator và chuyển trạng thái thành công, Backend gọi Nodeflow Executor.
- Executor sẽ đọc các bảng `NodeTask` và `NodeEdge` trong DB, dùng thuật toán "Duyệt đồ thị" (Graph Traversal - DFS/BFS) để chạy lần lượt từ Node đầu đến Node cuối.
- Dữ liệu đầu ra (Output) của Node A sẽ làm Dữ liệu đầu vào (Input) của Node B.

---

## 3. Thiết kế Kiến trúc Frontend (UI/UX)

Giao diện sẽ được chia làm 2 khu vực chính dành cho Quản trị viên (Admin/BPMN Designer):

1. **Màn hình Quản lý Danh mục (Registry Manager):** Dành cho Developer hoặc SysAdmin để định nghĩa các Condition/Validator mới, gõ code script vào ô `EvaluationScript` và lưu lại.
2. **Màn hình Visual Workflow Builder:** Dành cho BA hoặc Quản lý Vận hành:
   - Một giao diện kéo thả **Trạng thái (Status)** và vẽ các đường nối **Transition** (như giao diện Jira Workflow).
   - Khi click vào một đường nối, hiện ra 3 Tab: *Conditions, Validators, Post-Functions*.
   - Cho phép bấm "Thêm mới", chọn quy tắc từ Danh mục và điền tham số.
3. **Màn hình Visual Node Builder:** Giao diện sử dụng thư viện **`React Flow`** (hoặc `Vue Flow`) để người dùng thả các Node (Gửi Email, Gọi API) và dùng chuột kéo các sợi dây nối chúng lại với nhau để thiết kế tự động hóa.

---

## 4. Lộ trình Triển khai (Roadmap)

> [!TIP]
> Việc xây dựng một Workflow Engine hoàn chỉnh là một dự án lớn. Khuyến nghị chia thành 3 giai đoạn:

- **Giai đoạn 1 (Core & Registry):** Setup Database cho 3 bảng Danh mục. Làm màn hình Admin thêm/sửa/xóa danh mục. Tích hợp Scripting Engine chạy thử các logic cơ bản (Check Role, Check Hạn mức).
- **Giai đoạn 2 (Jira-style UI):** Làm giao diện cài đặt Transition cho phép gắn các Condition/Validator động dựa trên ParameterSchema. Ráp vào quy trình Thanh toán/Tạm ứng.
- **Giai đoạn 3 (Node-based Engine):** Xây dựng Nodeflow Executor ở Backend và làm màn hình kéo thả `React Flow` ở Frontend để thay thế cho Post-Function cơ bản.

---

> [!IMPORTANT]
> **User Review Required**
> 
> Dưới góc độ đầu tư, việc làm màn hình "Kéo thả Nodeflow" ở Giai đoạn 3 tốn rất nhiều nguồn lực Frontend. Bạn có muốn giữ nguyên Roadmap này, hay muốn ưu tiên Giai đoạn 1 & 2 trước và tạm thời dùng **n8n / Webhook** cho Post-Function để ra mắt sản phẩm nhanh hơn?
> Hãy cho tôi biết ưu tiên của bạn nhé!
