# Yêu cầu Đã Phê duyệt - 2026-07-01
*Dự án: Hệ thống Thanh toán Nội bộ (Internal Payment System)*
*Phê duyệt bởi: Stakeholder — Phiên họp 14:46 01/07/2026*

---

## [APPROVED] Mục 4: Đặc tả Chi tiết Cây Phê duyệt (Approval Tree)

### 4.1: Cấu trúc Cây Phê duyệt — Ví dụ Thực tế

| Priority | User | Limit |
|----------|------|-------|
| 10 | Nguyễn Văn A | 0 |
| 20 | Trần Văn B | 0 |
| 30 | Trương Anh T | 20,000,000 |
| 40 | Nguyễn PD | 0 |

**Quy tắc Priority:**
- Priority sắp xếp từ nhỏ đến lớn, **bước nhảy mặc định +10** (10, 20, 30, 40...).
- Mục đích bước nhảy +10: Cho phép **chen ngang** người duyệt mới vào giữa mà không cần đánh lại số toàn bộ.
- Hệ thống cung cấp nút **"Đánh lại số thứ tự" (Reindex)** để tự động sắp xếp lại Priority khi khoảng cách bị hẹp.

### 4.2: 4 Loại Phê duyệt (ApprovalType) — Định nghĩa Chính thức

#### `ANY` — Bất kỳ 1 người duyệt là qua
#### `ALL` — Tất cả phải duyệt mới qua
#### `VOTE` — Biểu quyết theo ngưỡng (VD: 3/5 người)
- Bổ sung trường `VoteThreshold` (int) vào cấu hình cây.
#### `ORG` — Chạy theo Cây phân cấp (⭐ Luồng chính)
- Rule 1 (Không Limit): Chạy tuần tự từ Priority nhỏ → lớn, tất cả duyệt.
- Rule 2 (Có Limit): Tại cấp có `Limit > 0`, nếu `TransactionAmount <= Limit` → CHỐT. Nếu vượt → leo tiếp.

### 4.3: Phản hồi & Chỉnh sửa Tính năng Tối ưu

#### 4.3.1. Versioning & Snapshot
- Snapshot version cây vào Transaction khi Submit.
- **Bổ sung**: Chức năng "Áp thay đổi cho toàn bộ giao dịch đang chạy" kèm cảnh báo rủi ro.

#### 4.3.2. Skip Logic → Đã bao gồm trong ORG Rule 2.

#### 4.3.3. Escalation Rule
- Cấu hình thời gian gửi lại thông báo (Notification/Email).
- Tự động leo cấp sau X giờ.
- Cấp cuối: KHÔNG leo nữa, chỉ gửi nhắc nhở định kỳ.

#### 4.3.4. Template Trees / ORG Sample
- Tự động tạo ORG Sample từ bảng `ApprovalPosition` (Generate from Positions).
- Hỗ trợ Clone từ cây đã tồn tại.

---

## [APPROVED] Mục 8: Hợp nhất cấu hình Bậc duyệt: Chức vụ & Nhân sự song song (18:25 01/07/2026)
- Loại bỏ toggle "Loại đối tượng".
- Mỗi dòng bậc duyệt hiển thị song song cả hai cột:
  - **Chức vụ (Position):** Bắt buộc.
  - **Nhân sự (Employee):** Có thể để trống.
- Khi áp dụng template: tự động điền Chức vụ, để trống Nhân sự.
- Định tuyến động (Runtime Routing) khi Nhân sự trống dựa vào Chức vụ và phòng ban của người tạo tờ trình.

## [APPROVED] Mục 9: Tách biệt màn hình Quản lý Cây phê duyệt và Mẫu phê duyệt (18:30 01/07/2026)
- **Mẫu phê duyệt (Approval Templates)** ở đường dẫn `/approval/template`: Chỉ quản lý cây mẫu (`IsTemplate = true`), ẩn cột chọn Nhân viên.
- **Cây phê duyệt (Approval Trees)** ở đường dẫn `/approval/tree`: Chỉ quản lý cây thực tế (`IsTemplate = false`), ẩn nút sinh mẫu vị trí.
- Thêm submenu **"Mẫu phê duyệt (Templates)"** vào sidebar dưới `Approval Flow`.

---

