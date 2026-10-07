# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE NOTIFICATIONSCHEME (MA TRẬN THÔNG BÁO ĐA KÊNH & QUẢN TRỊ SỰ KIỆN)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Trong một hệ thống luân chuyển chứng từ tài chính với hàng ngàn giao dịch phát sinh hàng ngày, việc đảm bảo thông tin phê duyệt và cảnh báo rủi ro được chuyển đến đúng người, đúng thời điểm và qua đúng kênh tiếp nhận là yếu tố sống còn để rút ngắn thời gian xử lý (SLA) và ngăn ngừa gian lận. Module **NotificationScheme** cung cấp ma trận cấu hình thông báo linh hoạt (Event-driven Notification Matrix) hỗ trợ đa kênh: In-App, Email, Telegram Bot, Zalo ZNS và Webhook.

### Mục tiêu cốt lõi:
1. **Quản trị Sự kiện Tập trung (Centralized Event Dispatcher):** Bắt trọn vẹn toàn bộ các sự kiện nghiệp vụ trong hệ thống: Tạo mới phiếu (`TRANSACTION_CREATED`), Đến lượt duyệt (`APPROVAL_REQUIRED`), Phiếu được duyệt (`TRANSACTION_APPROVED`), Bị từ chối (`TRANSACTION_REJECTED`), Bội chi ngân sách (`BUDGET_EXCEEDED_WARNING`), và Nhắc duyệt quá hạn (`SLA_OVERDUE_ALERT`).
2. **Ma trận Kênh Cấu hình Linh hoạt (Channel Mapping Matrix):** Cho phép Quản trị viên và từng Người dùng tự do cấu hình: Sự kiện nào gửi qua In-App, sự kiện nào gửi Email khẩn, sự kiện nào bắn thông báo vào nhóm Telegram Ban Giám Đốc.
3. **Mẫu Thông báo Động Đa Ngôn ngữ (Dynamic Template Engine):** Hỗ trợ soạn thảo mẫu thông báo với các biến số động (`{{requesterName}}`, `{{amount}}`, `{{currency}}`, `{{approvalLink}}`, `{{reason}}`) bằng cả Tiếng Việt và Tiếng Anh.
4. **Cơ chế Chống Spam & Giới hạn Tần suất (Smart Throttling & Digest):** Gom các thông báo nhỏ lẻ trong khoảng thời gian ngắn thành một bản tin tổng hợp (Daily/Hourly Digest) để tránh làm phiền Ban Lãnh đạo với hàng trăm email riêng lẻ.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **System Super Admin / Workspace Admin** | Thiết lập Ma trận thông báo mặc định của công ty, cấu hình tài khoản SMTP, Telegram Bot Token, và Webhook tích hợp với hệ thống ERP ngoài. |
| **Ban Giám Đốc / Người phê duyệt cấp cao** | Tùy biến nhận thông báo phê duyệt khẩn qua Telegram hoặc Email, cấu hình giờ nhận báo cáo tổng hợp. |
| **Kế toán & Nhân viên (End-users)** | Nhận thông báo chuông In-App khi phiếu của mình có tiến triển mới, bật/tắt nhận email cá nhân. |
| **Notification Background Worker** | Tác vụ ngầm xử lý hàng đợi (Queue), gửi lại khi lỗi (Retry Mechanism) và theo dõi trạng thái đã đọc/chưa đọc. |

---

## 3. MA TRẬN PHÂN PHỐI THÔNG BÁO (NOTIFICATION MATRIX)

```mermaid
graph TD
    A[Sự kiện Hệ thống: Event Triggered] --> B[Notification Routing Engine]
    
    subgraph "Các Kênh Phân Phối (Delivery Channels)"
        B --> C1[In-App Notification: Chuông Đỏ & WebSocket Thời Gian Thực]
        B --> C2[Email SMTP / SendGrid: Mẫu HTML Chuyên Nghiệp]
        B --> C3[Telegram Bot: Thông Báo Tức Thì + Nút Bấm Duyệt Nhanh]
        B --> C4[Zalo ZNS / SMS: Mã OTP & Cảnh Báo Tài Khoản]
        B --> C5[Webhook Outbound: Bắn Dữ Liệu Sang Hệ Thống Ngoài]
    end
    
    subgraph "Người Nhận Theo Ngữ Cảnh (Contextual Recipients)"
        C1 & C2 & C3 & C4 & C5 --> D1[Người Tạo Đề Xuất - Requester]
        C1 & C2 & C3 & C4 & C5 --> D2[Người Phê Duyệt Hiện Tại - Current Approver]
        C1 & C2 & C3 & C4 & C5 --> D3[Kế Toán Quản Trị & Thủ Quỹ - Accountants]
        C1 & C2 & C3 & C4 & C5 --> D4[Danh Sách Người Theo Dõi - Watchers]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-NOTI-01: Ưu tiên Giao phát Thông báo theo Mức độ Nghiêm trọng
- **Mức Cao nhất (CRITICAL - vd: Cảnh báo gian lận, Vượt hạn mức ngân sách lớn, Lệnh chi lương khẩn):** Bắt buộc kích hoạt đồng thời In-App + Email + Telegram đến CFO/CEO ngay lập tức (bỏ qua mọi cấu hình tắt thông báo cá nhân).
- **Mức Thường (NORMAL - vd: Phiếu đã được ký duyệt, Có bình luận mới):** Phân phối theo tùy chọn cài đặt cá nhân của người dùng.
- **Mức Thấp (LOW - vd: Bản tin đối soát cuối ngày):** Gom vào bản tin Digest định kỳ.

### BR-NOTI-02: Phê duyệt Trực tiếp Qua Kênh Thông báo (One-Click Approval)
- Hỗ trợ gửi Email và Telegram kèm Deep Link có mã hóa Token an toàn (`Secure Action Token`).
- Người phê duyệt có thể bấm nút **"Đồng ý Duyệt"** hoặc **"Từ chối"** trực tiếp từ Email hoặc Telegram mà không cần đăng nhập lại vào ứng dụng web nếu Token còn hiệu lực (tối đa 48 giờ).

### BR-NOTI-03: Thử lại Khi Gửi Lỗi (Exponential Backoff Retry)
- Nếu việc gửi Email hoặc Telegram gặp sự cố mạng (HTTP 5xx hoặc Timeout), hệ thống tự động đưa vào hàng đợi thử lại với thuật toán Exponential Backoff: Thử lại sau 1 phút, 5 phút, 15 phút và tối đa 5 lần trước khi đánh dấu `FAILED`.

### BR-NOTI-04: Lưu trữ và Tự Động Dọn Dẹp Lịch Sử
- Thông báo In-App được lưu trữ tối đa **180 ngày**. Sau thời gian này, các thông báo đã đọc sẽ được dọn dẹp để tối ưu hóa dung lượng cơ sở dữ liệu.

---

## 5. QUY TRÌNH PHÁT VÀ XỬ LÝ THÔNG BÁO ĐA KÊNH (EVENT DISPATCH FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor REQ as Nhân viên tạo đề xuất
    participant APP as Payment / Approval Module
    participant EVT as Notification Event Bus
    participant QUEUE as BullMQ / Redis Queue
    participant WORKER as Notification Worker
    actor CFO as Giám Đốc Tài Chính (Approver)

    REQ->>APP: Trình duyệt Phiếu Thanh Toán 50,000,000 VND
    APP->>EVT: Phát sự kiện 'APPROVAL_REQUIRED' (Payload: TransactionData, ApproverId: CFO)
    EVT->>QUEUE: Đẩy Job vào Hàng đợi gửi thông báo đa kênh
    
    par Kênh In-App
        WORKER->>CFO: Bắn WebSocket -> Hiển thị Chuông đỏ trên App
    and Kênh Email
        WORKER->>CFO: Gửi Email kèm nút bấm [Duyệt Nhanh]
    and Kênh Telegram
        WORKER->>CFO: Gửi tin nhắn Bot Telegram có đính kèm tệp PDF tóm tắt
    end
    
    CFO->>WORKER: Bấm [Duyệt Nhanh] trên Telegram Bot
    WORKER->>APP: Xác thực Token & Chuyển trạng thái giao dịch sang APPROVED
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Super Admin | Workspace Admin | Kế toán trưởng | Người dùng thường |
| :--- | :---: | :---: | :---: | :---: |
| Cấu hình SMTP, Telegram Bot, Webhook | ✅ | ✅ | ❌ | ❌ |
| Soạn thảo và chỉnh sửa Mẫu thông báo (Template) | ✅ | ✅ | ❌ | ❌ |
| Thiết lập Ma trận thông báo của Workspace | ✅ | ✅ | ✅ | ❌ |
| Bật/Tắt kênh nhận thông báo cá nhân | ✅ | ✅ | ✅ | ✅ (Chính mình) |
| Xem lịch sử gửi thông báo toàn hệ thống | ✅ | ✅ | ❌ | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Người nhận chặn tin nhắn Bot Telegram hoặc đổi Email:**
   - Hệ thống tự động ghi nhận trạng thái lỗi phân phối (`DELIVERY_FAILED`), cảnh báo cho Quản trị viên và tiếp tục phân phối qua kênh chuông In-App nội bộ.
2. **Nút Phê duyệt Nhanh trong Email bị click nhiều lần:**
   - Sử dụng cơ chế Khóa Idempotency Key: Thao tác click đầu tiên được xử lý thành công, các lần click tiếp theo sẽ chuyển hướng đến trang thông báo *"Giao dịch này đã được phê duyệt trước đó"*.
3. **Mất kết nối Redis Queue:**
   - Hệ thống áp dụng cơ chế Fallback ghi tạm các sự kiện thông báo vào bảng `NotificationOutbox` trong CSDL PostgreSQL để xử lý bù khi Redis hoạt động trở lại.
