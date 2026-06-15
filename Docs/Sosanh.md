# So sánh Kiến trúc: Jira Workflow vs Node-based Workflow

Khi thiết kế một hệ thống quản lý quy trình (BPM - Business Process Management) hoặc tự động hóa, có 2 trường phái kiến trúc phổ biến nhất hiện nay là **Jira-style Workflow (State-Machine)** và **Node-based Workflow (Flowchart/Graph)**.

Dưới đây là bảng phân tích và so sánh chi tiết giữa hai mô hình này để hiểu rõ tại sao hệ thống Thanh toán nội bộ của chúng ta lại chọn mô hình của Jira.

---

## 1. Bản chất cốt lõi của Mô hình

### Mô hình Jira Workflow (State-Machine)
- **Cốt lõi:** Tập trung vào **Trạng thái (Status)** và **Bước chuyển (Transition)**.
- **Cách hoạt động:** Một đối tượng (ví dụ: Phiếu thanh toán) luôn nằm "yên" tại một Trạng thái. Để đối tượng di chuyển sang trạng thái khác, một người dùng (hoặc hệ thống) phải "kích hoạt" một Bước chuyển.
- **Vị trí của Logic:** Toàn bộ logic kiểm tra và tự động hóa (Conditions, Validators, Functions) đều nằm trên "đường đi" (Transition).
- **Ví dụ:** Trạng thái *[Chờ Duyệt]* --(Bấm nút `Duyệt` + Kèm điều kiện/Hành động)--> Trạng thái *[Đã Duyệt]*.

### Mô hình Node-based Workflow (như n8n, Zapier, Camunda BPMN)
- **Cốt lõi:** Tập trung vào **Nút xử lý (Node/Task)** và **Luồng chảy (Flow)**.
- **Cách hoạt động:** Giống như một nhà máy. Dữ liệu (Payload) liên tục chảy qua các Node. Mỗi Node là một "nhà xưởng" đảm nhận một hành động cụ thể (Gửi email, Gọi API, Tính toán...). Trạng thái của đối tượng thường chính là "Nó đang bị kẹt ở Node nào?".
- **Vị trí của Logic:** Toàn bộ logic nằm ở chính các **Node**.
- **Ví dụ:** Node *[Nhận dữ liệu]* -> Node *[Gửi Email báo sếp]* -> Node *[Tạm dừng chờ Sếp click duyệt]* -> Node *[Cập nhật Database]*.

---

## 2. So sánh Chi tiết

| Tiêu chí | Jira-style (State-Machine) | Node-based Workflow (Flowchart) |
| :--- | :--- | :--- |
| **Góc nhìn (Perspective)** | **Human-centric** (Tập trung vào con người). Dựa trên câu hỏi: *"User đang ở đâu và được bấm nút gì?"* | **System-centric / Data-centric** (Tập trung vào dữ liệu). Dựa trên câu hỏi: *"Dữ liệu đi qua các bước tự động nào?"* |
| **Logic Quyền hạn (Permissions)** | Rất mạnh. Dễ dàng dùng *Conditions* để chặn nút bấm dựa theo chức vụ, phòng ban. | Kém hơn. Thường phải rẽ nhánh (If/Else Node) rất cồng kềnh nếu có luồng quyền hạn phức tạp. |
| **Xác thực dữ liệu (Validation)** | Có *Validators* chạy ngay khi user vừa submit form chuyển trạng thái. Báo lỗi tức thì trên UI. | Khó làm Validation tức thì trên UI. Thường data phải chạy vào Node kiểm tra, nếu lỗi thì đẩy thông báo ngược lại qua Email/Slack. |
| **UI/UX của End-User** | Đơn giản, rõ ràng. User chỉ thấy các nút bấm (Transitions) tương ứng với hành động họ được phép làm. | User thường không tương tác trực tiếp với Node UI. Họ thao tác ở hệ thống ngoài, sau đó dữ liệu mới được đẩy vào Flow. |
| **Tích hợp API ngoài** | Làm được thông qua *Post-Functions*, nhưng cấu hình mảng API/Code không trực quan bằng Node. | Cực kỳ mạnh mẽ và trực quan. Giao diện kéo thả nối dây (Wiring) giữa các hệ thống (CRM, ERP, Slack...). |
| **Quản lý Vòng lặp (Looping/Reject)** | Rất dễ. Chỉ cần vẽ Transition quay ngược lại Status cũ (vd: *Đã Duyệt* -> *Làm Lại*). Đối tượng nằm yên ở đó. | Phức tạp. Các luồng (Edge) đi ngược có thể gây ra vòng lặp vô hạn (Infinite loop) nếu không quản lý kỹ Node trạng thái. |

---

## 3. Vì sao Hệ thống Quản lý Thanh toán (Budget/Payment) nên dùng Jira-style?

Hệ thống thanh toán nội bộ của một công ty mang những đặc thù sau:
1. **Nặng về Phê duyệt (Heavy Approvals):** Yêu cầu sự tham gia của con người ở nhiều cấp (Trưởng phòng, Kế toán, Giám đốc) và phụ thuộc vào biến số tài chính (Hạn mức tiền).
2. **Yêu cầu tính Pháp lý & Lưu vết chặt chẽ:** Khi một người Reject hay Approve, hệ thống cần chặn lại để yêu cầu nhập Lý do, Kiểm tra file đính kèm, Check ngân sách theo thời gian thực (Validation).
3. **Chu kỳ sống dài:** Một phiếu thanh toán có thể nằm ở trạng thái "Chờ Sếp duyệt" vài ngày. Nó cần nằm yên ở một cái "rổ" (Status) cố định để hiển thị lên Dashboard thay vì bị treo ở một Node đang xử lý.

**Kết luận:**
- Nếu bạn đang xây dựng một hệ thống **Tích hợp tự động hóa (Integration Automation)** (ví dụ: Có đơn hàng từ Shopee -> Bắn vào CRM -> Bắn SMS cho khách), **Node-based Workflow** là vua.
- Nhưng vì chúng ta đang xây dựng một hệ thống **Quản lý Quy trình Nghiệp vụ Nội bộ (Internal Business Process/Ticketing)**, nơi con người là trung tâm của các quyết định, thì **Jira-style Workflow (với Conditions, Validators, Functions)** là lựa chọn **chính xác, bảo mật và dễ quản lý UI/UX nhất**.
