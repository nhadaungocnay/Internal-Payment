# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE COMMENT (THẢO LUẬN & TRAO ĐỔI TRÊN CHỨNG TỪ)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Trong quy trình luân chuyển chứng từ tài chính, việc trao đổi, giải trình và làm rõ các hạng mục chi tiêu giữa Người lập đề xuất, Kế toán viên và Ban Lãnh đạo là nghiệp vụ diễn ra liên tục. Module **Comment** cung cấp không gian tương tác cộng tác thời gian thực (Real-time Collaboration) gắn liền trực tiếp trên từng phiếu giao dịch (`Request`, `Payment`, `Advance`, `Payroll`, `BudgetChange`).

### Mục tiêu cốt lõi:
1. **Lưu vết Trao đổi Minh bạch (Contextual Discussion Thread):** Mọi ý kiến phản biện, yêu cầu bổ sung chứng từ, hoặc giải trình vượt định mức đều được lưu giữ ngay tại phiếu giao dịch liên quan, không bị phân tán qua Email/Zalo/Slack bên ngoài.
2. **Hỗ trợ Tính năng Nhắc tên & Thông báo Tức thời (@mention & Notification):** Cho phép người dùng tag trực tiếp đồng nghiệp hoặc cấp trên (`@username`), kích hoạt thông báo chuông In-app và Email thông báo tức thì.
3. **Phân biệt Bình luận Nội bộ & Công khai (Visibility Control):** Cho phép Kế toán / Ban Giám Đốc tạo các ghi chú nội bộ (Internal Private Note) chỉ những người có thẩm quyền phê duyệt mới nhìn thấy, không hiển thị cho nhân viên thường.
4. **Tích hợp Chặt chẽ với Nhật ký Kiểm toán (Audit Trail Sync):** Mọi hành động thêm bình luận, sửa nội dung hoặc đính kèm tệp trong phần trao đổi đều được ghi lại trong dòng thời gian kiểm toán (`TransactionAuditLog`).

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Người tạo phiếu (Requester)** | Giải trình chi tiết các khoản chi, trả lời câu hỏi chất vấn của Kế toán hoặc Người phê duyệt. |
| **Kế toán Kiểm soát (Accountant)** | Yêu cầu người tạo bổ sung hóa đơn hợp lệ, đính kèm lại báo giá, hoặc điều chỉnh mã chi phí. |
| **Người phê duyệt (Approver / CFO / CEO)** | Đưa ra ý kiến chỉ đạo, yêu cầu đàm phán lại giá với nhà cung cấp trước khi bấm duyệt/từ chối. |
| **Người theo dõi (Watcher)** | Được gắn thẻ hoặc tự thêm vào danh sách theo dõi để nắm tiến độ xử lý chứng từ. |

---

## 3. CƠ CHẾ HOẠT ĐỘNG & LUỒNG BÌNH LUẬN (DISCUSSION ARCHITECTURE)

```mermaid
graph TD
    A[Giao dịch: Payment / Request / Advance] --> B[Comment Thread - Luồng Trao Đổi]
    
    B --> C1[Public Comment: Mọi người xem phiếu đều thấy]
    B --> C2[Internal Note: Chỉ Kế toán & Người Duyệt thấy]
    
    subgraph "Các Thành Phần Trong Bình Luận"
        C1 & C2 --> D1[Nội dung Rich Text / Markdown]
        C1 & C2 --> D2[Đính kèm Tệp tin / Ảnh chụp nhanh]
        C1 & C2 --> D3[Thẻ Nhắc tên: @CEO, @KetoanTrưởng]
    end
    
    subgraph "Kênh Phản Hồi & Kích Hoạt (Triggers)"
        D3 --> E1[In-App Notification Chuông Đỏ]
        D3 --> E2[Email Cảnh Báo Trực Tiếp]
        D3 --> E3[Tự động thêm Người được tag vào danh sách Watcher]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-CMT-01: Ràng buộc Tính Toàn vẹn & Chống Sửa Xóa Tùy Tiện
- Người dùng chỉ có quyền chỉnh sửa nội dung bình luận của chính mình trong vòng **15 phút** kể từ thời điểm gửi.
- Sau 15 phút, nội dung bị khóa cố định. Mọi chỉnh sửa (nếu có) sẽ hiển thị cờ `(Đã chỉnh sửa lúc HH:mm)` kèm lịch sử bản sửa đổi cũ để phục vụ kiểm toán.
- Không cho phép xóa vật lý bình luận; chỉ cho phép đánh dấu cờ `isDeleted = true` và chỉ có Admin mới có quyền thu hồi bình luận vi phạm.

### BR-CMT-02: Phân quyền Xem Bình luận Nội bộ (Private Internal Note)
- Bình luận được đánh dấu cờ `isInternal = true` chỉ hiển thị cho người dùng có vai trò: `ACCOUNTANT`, `CHIEF_ACCOUNTANT`, `APPROVER`, `ADMIN`.
- Nhân viên tạo phiếu và người xem thông thường sẽ hoàn toàn không nhìn thấy sự tồn tại của các bình luận nội bộ này.

### BR-CMT-03: Tự động Bổ sung Người Theo dõi (Auto Watcher On Mention)
- Khi một người dùng được `@nhắc_tên` trong bình luận của một giao dịch, hệ thống tự động thêm người dùng đó vào bảng `TransactionWatcher` của giao dịch đó (nếu chưa có), giúp họ tiếp tục nhận được các thông báo cập nhật trạng thái tiếp theo của chứng từ.

### BR-CMT-04: Đính kèm Tệp tin trong Bình luận
- Tệp đính kèm gửi kèm bình luận tuân theo toàn bộ chính sách bảo mật và hạn chế dung lượng của Module `Attachment`.

---

## 5. QUY TRÌNH TRAO ĐỔI & GỬI THÔNG BÁO TỨC THÌ (REAL-TIME FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor KT as Kế toán viên
    participant FE as Frontend Client
    participant API as Comment Service
    participant NOTI as Notification Engine
    actor REQ as Nhân viên tạo phiếu

    KT->>FE: Nhập bình luận: "@van.a Hóa đơn số 123 thiếu chữ ký số người bán, vui lòng bổ sung!"
    FE->>API: POST /api/v1/comments (entityType: 'PAYMENT', entityId: 'pay-uuid', content, mentions)
    API->>API: Lưu trữ CSDL + Ghi vết Audit Log
    API->>NOTI: Kích hoạt sự kiện MentionedInComment (mentionUserIds: ['user-a-uuid'])
    NOTI-->>FE: Bắn tín hiệu WebSocket thời gian thực (Cập nhật UI của tất cả người đang mở phiếu)
    NOTI->>REQ: Gửi Thông báo Chuông + Email thông báo yêu cầu bổ sung chứng từ
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Admin | Kế toán / Ban Giám Đốc | Người tạo phiếu | Người được cấp quyền xem |
| :--- | :---: | :---: | :---: | :---: |
| Gửi bình luận công khai | ✅ | ✅ | ✅ | ✅ |
| Gửi ghi chú nội bộ (`isInternal = true`) | ✅ | ✅ | ❌ | ❌ |
| Sửa bình luận của chính mình (trong 15p) | ✅ | ✅ | ✅ | ✅ |
| Xem ghi chú nội bộ | ✅ | ✅ | ❌ | ❌ |
| Thu hồi / Xóa bình luận sai quy định | ✅ | ❌ | ❌ | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Tag tên nhân sự đã nghỉ việc (`status = TERMINATED`):**
   - Hệ thống tự động lọc bỏ các tài khoản vô hiệu hóa khỏi danh sách gợi ý `@mention` và không gửi thông báo.
2. **Gửi bình luận khi phiếu giao dịch đã bị Hủy (`CANCELLED`) hoặc Đóng (`CLOSED`):**
   - Hệ thống vẫn cho phép người dùng để lại ghi chú giải trình sau khi đóng phiếu phục vụ tra cứu hậu kiểm toán.
3. **Mất kết nối WebSocket thời gian thực:**
   - Client tự động Fallback sang cơ chế Polling định kỳ 30 giây để đảm bảo không bị bỏ lỡ thông tin trao đổi mới.
