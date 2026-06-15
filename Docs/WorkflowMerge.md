# Sự kết hợp hoàn hảo: Hybrid Workflow (Jira-style + Node-based)

Bạn hoàn toàn có thể kết hợp hai mô hình này lại với nhau! Việc kết hợp (Hybrid) không những khả thi mà còn là xu hướng kiến trúc của các hệ thống Enterprise Software hiện đại bậc nhất. 

Thay vì bắt một mô hình phải làm tốt tất cả mọi việc, chúng ta sẽ giao cho chúng làm đúng thế mạnh của mình. Mô hình kết hợp này gọi là **Macro-Micro Workflow Architecture**.

---

## 1. Cơ chế Hoạt động của Hybrid Workflow

Sự kết hợp diễn ra ở điểm giao thoa duy nhất: **Post-Functions của Jira Workflow sẽ đóng vai trò là Trigger (bước khởi tạo) cho Node-based Workflow.**

### Tầng Macro (Giao diện & Con người): Jira-style
Tầng này chịu trách nhiệm quản lý vòng đời dữ liệu, UI/UX và tương tác của con người.
- **Status:** Xác định "Rổ" chứa Phiếu thanh toán để hiển thị lên màn hình (Ví dụ: Tab "Chờ Duyệt", Tab "Đã Thanh Toán").
- **Conditions:** Ẩn/hiện nút "Duyệt" tùy vào chức vụ người đang đăng nhập.
- **Validators:** Ép người dùng phải đính kèm File hoặc nhập Lý do trên giao diện trước khi được đi tiếp.

### Tầng Micro (Tự động hóa & Tích hợp API): Node-based
Tầng này nằm chìm ở dưới Backend, hoàn toàn không dính dáng đến UI của user thao tác.
- Trong bảng `TransitionFunction` mà chúng ta vừa thiết kế, thay vì code cứng một hành động gửi email, chúng ta sẽ cấu hình: `FunctionType = 'TriggerNodeFlow'` và `Configuration = {"flowId": "flow_123"}`.
- Ngay khi User bấm "Duyệt" thành công, hệ thống Jira-style sẽ "bắn" một tín hiệu (Trigger) đánh thức luồng Node số `123`.
- Từ đây, Node-based Workflow (n8n, Node-RED, hoặc tự build) sẽ tiếp quản để chạy một chuỗi tự động hóa: 
  `[Node Nhận Tín Hiệu] -> [Node Gọi API Ngân hàng] -> [Node Lấy Tỉ giá] -> [Node Bắn tin nhắn Slack cho Sếp] -> [Node Lưu Log]`.

---

## 2. Thiết kế Cơ sở Dữ liệu cho Hybrid

Với file `Budget_V4.ndm2` hiện tại, hệ thống của bạn **đã hoàn toàn sẵn sàng** cho mô hình Hybrid này. Không cần sửa đổi lại cấu trúc Jira-style.

Bạn chỉ cần xây dựng thêm cụm Database cho Node-based (Ví dụ bảng `NodeFlow`, `NodeEdge`, `NodeTask`) và liên kết chúng lại thông qua bảng `TransitionFunction`:

**Bảng `TransitionFunction`:**
| WorkflowStatusTransitionID | FunctionType | Configuration |
| :--- | :--- | :--- |
| `[ID chuyển từ Chờ -> Đã Duyệt]` | `TriggerNodeFlow` | `{"flowId": "GUID-cua-luong-thanh-toan-ngan-hang"}` |
| `[ID chuyển từ Chờ -> Hủy]` | `TriggerNodeFlow` | `{"flowId": "GUID-cua-luong-gui-email-xin-loi"}` |

---

## 3. Tại sao lại tích hợp Node-based chủ yếu vào Function?
Nhận định của bạn hoàn toàn chính xác. Dù về lý thuyết, chúng ta có thể gọi Nodeflow ở cả Condition và Validator, nhưng thực tế kiến trúc **tốt nhất là chỉ tích hợp vào Post-Function**. Lý do:

1. **Hiệu năng giao diện (UI Performance):**
   - **Condition** được hệ thống gọi liên tục mỗi khi user load trang để quyết định có vẽ nút bấm (Duyệt, Hủy...) ra màn hình hay không. Nếu gọi Nodeflow ở đây, UI sẽ bị treo (lag) chờ API trả về, trải nghiệm rất tệ.
   - **Validator** chạy ngay khi user bấm submit. Dù có thể dùng Nodeflow, nhưng thường ưu tiên chạy script native hoặc Regex để phản hồi lỗi (báo đỏ) lập tức cho user.
2. **Bản chất của Node-based (Side-effects):**
   - Node-based sinh ra để xử lý các "Tác vụ có tác động phụ" (Side-effects) như Ghi DB, Bắn API, Gửi Email. Các tác vụ này chỉ nên xảy ra **khi và chỉ khi** Transition đã được xác nhận thành công và chắc chắn hợp lệ.
   - Do đó, đặt ở **Post-Function** (sau khi đã đi qua Condition và Validator) là vị trí an toàn tuyệt đối.

---

## 4. Lợi ích của Kiến trúc Hybrid

1. **Giao diện Người dùng "Sạch sẽ" (Clean UI):** Người dùng vẫn có trải nghiệm đơn giản, quen thuộc của Jira (Chỉ bấm các nút chuyển trạng thái, điền form). Họ không bị ngợp bởi các lưu đồ nối dây chằng chịt.
2. **Không Rủi Ro "Loop Vô Hạn":** Do Jira-style quản lý Status ở vòng ngoài, phiếu thanh toán luôn nằm ở một Trạng thái cố định và an toàn. Nếu Node-based Workflow bên trong bị lỗi (Ví dụ rớt mạng khi gọi API ngân hàng), phiếu vẫn nằm yên ở Status đó, không bị mất data hay treo hệ thống.
3. **Mở Rộng Tự Động Hóa Vô Tận (Infinite Scalability):** Bất cứ khi nào công ty có thêm phần mềm mới (Slack, Zalo, ERP thứ 3, App Ngân Hàng), team Dev chỉ việc vào giao diện Node-based kéo thả thêm một Node nối vào Flow cũ, mà **không cần đụng một dòng code nào** vào luồng Phê duyệt (Approval) của Jira-style.

**Kết luận:**
Việc kết hợp này tạo ra một hệ thống "Bất khả chiến bại": **Chặt chẽ như Jira trong quản lý con người - Linh hoạt như n8n trong tự động hóa máy móc.** 
Nếu bạn muốn theo hướng này, ở giai đoạn MVP (Phase 1-2) chúng ta sẽ code cứng các Function cơ bản, và ở Phase 3-4 chúng ta sẽ tích hợp một Node-engine (như n8n) vào thông qua Webhook Post-Functions.
