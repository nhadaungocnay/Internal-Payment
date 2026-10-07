# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE TRANSLATION (HỆ THỐNG ĐA NGÔN NGỮ & QUẢN TRỊ TỪ ĐIỂN I18N)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Trong môi trường doanh nghiệp đa quốc gia hoặc các liên doanh có chuyên gia nước ngoài làm việc, việc rào cản ngôn ngữ gây chậm trễ trong quy trình phê duyệt tài chính là vấn đề thường gặp. Module **Translation** cung cấp giải pháp Quốc tế hóa (Internationalization - i18n) và Địa phương hóa (Localization - l10n) toàn diện cho hệ thống Thanh Toán Nội Bộ (TTNB), hỗ trợ song ngữ mặc định: **Tiếng Việt (vi-VN)** và **Tiếng Anh (en-US)**, cùng khả năng mở rộng sang tiếng Nhật (ja-JP) và tiếng Hàn (ko-KR).

### Mục tiêu cốt lõi:
1. **Bản địa hóa Giao diện Người dùng Liền mạch (Frontend UI Localization):** Đồng bộ hóa toàn bộ nhãn giao diện (Labels, Buttons, Placeholders, Form Tooltips, Status Badges) trên nền tảng Next.js (thư viện `next-intl`), tự động thay đổi ngôn ngữ theo thiết lập của trình duyệt hoặc tùy chọn của người dùng.
2. **Quản lý Thông điệp Lỗi & Phản hồi Backend Chuẩn hóa (Backend API Localization):** Tự động dịch mã thông báo lỗi, câu cảnh báo nghiệp vụ và thông điệp trả về từ NestJS API theo Header `Accept-Language` của yêu cầu gửi lên.
3. **Từ điển Thuật ngữ Kế toán - Tài chính Chuẩn Quốc tế (Financial Glossary Consistency):** Đảm bảo tính nhất quán tuyệt đối của các thuật ngữ chuyên ngành (VD: `Tạm ứng` $\rightarrow$ `Advance / Cash Advance`, `Quyết toán hoàn ứng` $\rightarrow$ `Advance Settlement / Reimbursement`, `Hao phí ngân sách` $\rightarrow$ `Budget Consumption`).
4. **Quản trị Từ điển Động Trực Tuyến (Dynamic In-App Translation Management):** Cho phép Quản trị viên cập nhật hoặc chỉnh sửa các câu dịch trực tiếp trên giao diện Admin mà không cần phải can thiệp vào mã nguồn hoặc Re-deploy lại hệ thống.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Quản trị viên Hệ thống / Biên dịch viên (Translator)** | Quản lý kho từ điển i18n, thêm mới ngôn ngữ được hỗ trợ, điều chỉnh các thuật ngữ hiển thị trên giao diện hoặc mẫu email. |
| **Chuyên gia Nước ngoài / Quản lý Expat (Approver)** | Sử dụng giao diện tiếng Anh để xem xét, nắm bắt nội dung đề xuất và ký duyệt chứng từ chính xác. |
| **Nhân viên / Kế toán viên trong nước** | Sử dụng giao diện tiếng Việt chuẩn mực theo thuật ngữ kế toán Việt Nam. |
| **Hệ thống Frontend & Backend Engine** | Tự động phân giải ngôn ngữ phù hợp dựa trên Context của phiên làm việc. |

---

## 3. KIẾN TRÚC TỔ CHỨC TỪ ĐIỂN I18N (TRANSLATION ARCHITECTURE)

```mermaid
graph TD
    A[Kho Từ Điển Đa Ngôn Ngữ Tập Trung] --> B1[Tiếng Việt: vi.json / vi-VN]
    A --> B2[Tiếng Anh: en.json / en-US]
    A --> B3[Từ Điển Động CSDL - Dynamic DB Overrides]
    
    subgraph "Không gian Tên (Namespaces Phân Vùng)"
        B1 & B2 --> C1[common: Nút bấm, Xác nhận, Phân trang]
        B1 & B2 --> C2[budget: Ngân sách, Hạn mức, Điều chuyển]
        B1 & B2 --> C3[payment: Thanh toán, Ủy nhiệm chi, Hóa đơn]
        B1 & B2 --> C4[advance: Tạm ứng, Hoàn ứng, Công nợ]
        B1 & B2 --> C5[workflow: Trạng thái duyệt, Hành động FSM]
        B1 & B2 --> C6[errors: Mã lỗi chi tiết & Cảnh báo an toàn]
    end
    
    subgraph "Tiêu Thụ Đầu Cuối (Consumers)"
        C1 & C2 & C3 & C4 & C5 & C6 --> D1[Frontend: next-intl Server/Client Components]
        C1 & C2 & C3 & C4 & C5 & C6 --> D2[Backend: NestJS I18nService & Filters]
        C1 & C2 & C3 & C4 & C5 & C6 --> D3[Mẫu Email & Bản tin Thông báo Đa Ngôn Ngữ]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-TRN-01: Quy tắc Đặt Khóa Dịch Chuẩn (Hierarchical Key Convention)
- Khóa dịch được đặt tên theo quy tắc viết thường cách nhau bởi dấu chấm (`dot.notation`), bắt đầu bằng tiền tố Namespace:
  - `common.buttons.submit`: "Gửi duyệt" / "Submit"
  - `budget.errors.exceeded`: "Ngân sách không đủ để thực hiện giao dịch này" / "Insufficient budget to perform this transaction"
  - `workflow.status.pending_cfo`: "Chờ Giám đốc Tài chính duyệt" / "Pending CFO Approval"

### BR-TRN-02: Cơ chế Dự phòng Ngôn ngữ (Language Fallback Hierarchy)
- Khi một khóa dịch chưa được định nghĩa trong ngôn ngữ đích (VD: Tiếng Anh `en` bị thiếu khóa mới thêm):
  - Hệ thống tự động Fallback sang ngôn ngữ mặc định là **Tiếng Việt (`vi`)**.
  - Nếu ngôn ngữ mặc định cũng thiếu, hệ thống hiển thị chuỗi khóa gốc (VD: `[budget.errors.new_rule]`) thay vì làm sập trang web.

### BR-TRN-03: Định dạng Số, Tiền tệ và Ngày tháng theo Chuẩn Địa phương (Intl Formatting)
- **Tiếng Việt (`vi-VN`):**
  - Số tiền: `1.500.000,50 VND` (Dấu chấm phân cách hàng nghìn, dấu phẩy phân cách thập phân).
  - Ngày tháng: `25/03/2026 14:30`.
- **Tiếng Anh (`en-US`):**
  - Số tiền: `$1,500,000.50 USD` (Dấu phẩy phân cách hàng nghìn, dấu chấm phân cách thập phân).
  - Ngày tháng: `Mar 25, 2026 02:30 PM`.

### BR-TRN-04: Lưu trữ Cache Bộ Nhớ Tối Ưu Tốc Độ (Redis Translation Cache)
- Toàn bộ từ điển được tải sẵn vào bộ nhớ đệm (In-memory Cache / Redis). Khi Quản trị viên cập nhật câu dịch mới trong CSDL, hệ thống phát tín hiệu `Cache Invalidation` để cập nhật tức thì trên toàn bộ cụm máy chủ.

---

## 5. QUY TRÌNH ĐỒNG BỘ VÀ PHÂN GIẢI NGÔN NGỮ (I18N RESOLUTION FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng Expat
    participant Browser as Trình duyệt Web Next.js
    participant API as Backend NestJS API
    participant I18N as I18n Engine & Cache

    User->>Browser: Chọn chuyển đổi ngôn ngữ sang [English]
    Browser->>Browser: Lưu Cookie 'NEXT_LOCALE=en' & Chuyển URL sang '/en/payments'
    Browser->>I18N: Nạp gói tin từ điển 'en.json' cho các Namespace cần thiết
    Browser-->>User: Giao diện hiển thị toàn bộ bằng Tiếng Anh
    
    User->>Browser: Bấm nút "Submit Payment"
    Browser->>API: Gửi POST /api/v1/payments (Header: 'Accept-Language: en-US,en;q=0.9')
    API->>I18N: Phân giải thông điệp trả về theo Locale 'en'
    API-->>Browser: Trả về { message: "Payment request submitted successfully", data: {...} }
    Browser-->>User: Hiển thị Toast thông báo thành công bằng Tiếng Anh
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Super Admin | Workspace Admin | Biên dịch viên | Người dùng thông thường |
| :--- | :---: | :---: | :---: | :---: |
| Thêm mới / Xóa ngôn ngữ hệ thống | ✅ | ❌ | ❌ | ❌ |
| Chỉnh sửa nội dung từ điển trực tuyến | ✅ | ✅ | ✅ | ❌ |
| Xuất / Nhập gói tệp tin dịch (PO/JSON) | ✅ | ✅ | ✅ | ❌ |
| Chọn ngôn ngữ hiển thị cá nhân | ✅ | ✅ | ✅ | ✅ (Chính mình) |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Dữ liệu do người dùng nhập tự do (User-generated Content):**
   - Tên sản phẩm, lý do chi tiêu, ghi chú bình luận do người dùng tự nhập sẽ được giữ nguyên theo ngôn ngữ gốc của người nhập (không tự động dịch máy để tránh sai lệch ngữ nghĩa pháp lý).
2. **Biến số nội suy bị thiếu giá trị (Missing Interpolation Parameter):**
   - Nếu chuỗi dịch yêu cầu `{{amount}}` nhưng mã nguồn truyền `null`: Hệ thống tự động thay thế bằng giá trị rỗng `""` hoặc `0` mà không gây lỗi thực thi `TypeError`.
3. **Chuyển đổi ngôn ngữ khi đang nhập dở biểu mẫu (In-form Locale Switch):**
   - Client state giữ nguyên toàn bộ dữ liệu người dùng đã điền trong các ô Input và chỉ render lại các nhãn tiêu đề (Labels).
