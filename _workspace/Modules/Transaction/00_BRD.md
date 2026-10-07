# Transaction: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ & Bối cảnh Chiến lược (Business Overview)
- **Mục tiêu module:** Phân hệ Sổ Cái Giao Dịch (`Transaction`) là **Node Trục Xương Sống (Universal Transaction Backbone)** của toàn bộ hệ thống Thanh Toán Nội Bộ. Mọi nghiệp vụ giao dịch phát sinh từ các phân hệ `Payment`, `Advance`, `Request`, `Expense`, `Payroll` khi khởi tạo đều được đóng gói thành một `Transaction Node` chuẩn hóa để quản lý mã định danh thống nhất, điều phối trạng thái luồng duyệt, phân bổ quyền xử lý động, thiết lập mạng lưới liên kết chéo (`TransactionLink`), phân quyền theo dõi (`TransactionWatcher`) và lưu vết kiểm toán bất biến (`TransactionAuditLog`).
- **Phạm vi áp dụng:** Toàn bộ 100% các phân hệ tài chính và quy trình giao dịch trong doanh nghiệp.
- **Chủ sở hữu nghiệp vụ:** Giám đốc Tài chính (CFO), Kế toán trưởng, Ban Kiểm soát Nội bộ & Kiểm toán.

---

## 2. Các Tác nhân & Ma trận Phân quyền (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Requester (Người tạo)** | Nhân viên phát sinh giao dịch | Khởi tạo đơn, nhận mã số tự động, theo dõi tiến độ phê duyệt trên Timeline, hủy đơn khi còn ở trạng thái nháp |
| **Current Assignee (Người xử lý hiện tại)** | Người được chỉ định duyệt/xử lý tại bước hiện tại | Nhận thông báo giao việc, xem xét hồ sơ, phê duyệt, từ chối, yêu cầu bổ sung chứng từ, chuyển tiếp quyền xử lý |
| **Watcher (Người theo dõi)** | Trưởng bộ phận, Kế toán trưởng, Kiểm toán | Nhận thông báo cập nhật trạng thái thời gian thực, xem toàn bộ tiến trình và chứng từ mà không can thiệp trực tiếp vào luồng duyệt |
| **Accountant (Kế toán)** | Kiểm soát viên dòng tiền | Kiểm tra mã loại giao dịch (`TransactionType`), rà soát số tiền, đối soát hạch toán sổ cái và liên kết ngân sách |
| **System Admin** | Quản trị cấu hình hệ thống | Cấu hình tiền tố sinh mã (`Prefix`), ma trận hành vi thanh toán (`PaymentBehavior`), quy tắc liên kết đơn |

---

## 3. Danh sách Ca sử dụng Chi tiết (Detailed User Stories & Use Cases)

- **US-TX-01 (Sinh Mã Giao Dịch Tự Động):** Là một Người tạo đơn, Tôi muốn hệ thống tự động cấp phát một mã số giao dịch duy nhất (VD: `PAY-2026-000123`, `ADV-2026-000456`) ngay khi tạo đơn, Để dễ dàng tra cứu, trao đổi và đối soát trên toàn hệ thống.
- **US-TX-02 (Theo dõi Vết Duyệt & SLA):** Là một Người tạo đơn / Quản lý, Tôi muốn xem chi tiết dòng thời gian xử lý của đơn (Ai đang giữ đơn, thời gian chờ là bao lâu), Để đôn đốc tiến độ phê duyệt không bị trễ hạn.
- **US-TX-03 (Thiết lập Người theo dõi - Watchers):** Là một Trưởng phòng / Kế toán, Tôi muốn tự động hoặc thủ công thêm mình vào danh sách theo dõi của một đơn, Để luôn nhận được thông báo khi đơn được duyệt hoặc chi tiền.
- **US-TX-04 (Mạng lưới Liên kết Giao dịch - Transaction Links):** Là một Kế toán thanh toán, Tôi muốn xem toàn bộ cây liên kết của đơn (Ví dụ: Phiếu Payment này được tạo từ Request nào, và đang cấn trừ những phiếu Advance nào), Để kiểm soát dòng tiền minh bạch 100%.
- **US-TX-05 (Kiểm toán Bất biến - Audit Trail):** Là một Kiểm toán viên nội bộ, Tôi muốn xem lại lịch sử từng mili-giây mọi thao tác thay đổi số tiền, trạng thái, người duyệt, Để phát hiện gian lận và phục vụ thanh tra tài chính.

---

## 4. Luồng Nghiệp vụ Chuẩn & Vòng đời Giao dịch (Transaction Lifecycle Flow)

```mermaid
flowchart TD
    subgraph Init["1. Khởi tạo & Cấp mã"]
        A[Người dùng tạo đơn] --> B["Sinh Mã Tự Động: [Prefix]-[Năm]-[Số thứ tự]"]
        B --> C["Gán Assignee ban đầu & Khởi tạo Sổ nhật ký AuditLog"]
    end

    subgraph Routing["2. Điều phối Trạng thái & Định tuyến Assignee"]
        C --> D["Nộp đơn vào Workflow Engine"]
        D --> E{"Chuyển bước duyệt"}
        E --> F["Cập nhật CurrentAssigneeID sang Người duyệt mới"]
        F --> G["Bắn Notification cho Assignee và toàn bộ Watchers"]
        G --> H["Ghi nhận dòng thời gian vào WorkflowHistory & AuditLog"]
    end

    subgraph LinkMgmt["3. Mạng lưới Liên kết Chéo (TransactionLink)"]
        H --> I{"Có liên kết đơn khác?"}
        I -->|Có| J["Tạo TransactionLink: PARENT_CHILD / ADVANCE_CLEARING / INHERITANCE"]
        I -->|Không| K[Tiếp tục luồng]
    end

    subgraph Finish["4. Đóng Giao Dịch & Khóa Dữ liệu"]
        J & K --> L["Hoàn tất chi tiền / Đóng đơn (COMPLETED)"]
        L --> M["Khóa bất biến dữ liệu, lưu trữ kiểm toán vĩnh viễn"]
    end
```

---

## 5. Quy tắc Nghiệp vụ Cốt lõi (Strict Business Rules)

1. **BR-TX-01 (Quy chuẩn Sinh Mã Giao Dịch Độc Nhất):**
   - Mã giao dịch tuân thủ format: `[Mã_Tiền_Tố]-[Năm]-[Số_Tự_Tăng_6_Chữ_Số]`.
   - Ví dụ: `PAY-2026-000001` (Thanh toán), `ADV-2026-000001` (Tạm ứng), `REQ-2026-000001` (Đề xuất mua sắm), `PAYROLL-2026-000001` (Bảng lương).
   - Mã phải là duy nhất tuyệt đối (`UNIQUE INDEX`) trên toàn bộ cơ sở dữ liệu.
2. **BR-TX-02 (Cơ chế Phân quyền Người xử lý Hiện tại - Dynamic Assignee):**
   - Tại mỗi thời điểm, chỉ duy nhất `CurrentAssigneeID` (hoặc người được ủy quyền hợp lệ) mới có quyền thực hiện các nút hành động (Duyệt / Từ chối / Chuyển tiếp).
3. **BR-TX-03 (Quy tắc Mạng lưới Liên kết - TransactionLink Integrity):**
   - Không cho phép tạo liên kết vòng lặp (Cyclic Linking: Đơn A trỏ B, B trỏ lại A).
   - Khi một đơn cha bị hủy (`CANCELLED`), hệ thống tự động cảnh báo hoặc xử lý dây chuyền các đơn con liên kết theo cấu hình `PaymentBehavior`.
4. **BR-TX-04 (Tính Bất biến của Nhật ký Kiểm toán - Immutable Audit Logging):**
   - Bảng `TransactionAuditLog` chỉ hỗ trợ thao tác `INSERT`. Tuyệt đối cấm mọi câu lệnh `UPDATE` hoặc `DELETE` trên bảng này.
5. **BR-TX-05 (Bảo vệ Xung đột Đồng thời - Concurrency Control):**
   - Mọi thao tác cập nhật trạng thái Transaction bắt buộc sử dụng Khóa bi quan (`SELECT FOR UPDATE`) để ngăn ngừa 2 cấp duyệt bấm đồng thời gây sai lệch dữ liệu.

---

## 6. Xử lý Ngoại lệ & Kịch bản Rủi ro (Edge Cases & Exception Handling)
- **EC-TX-01 (Trùng mã số do thao tác đồng thời):** Hệ thống sử dụng PostgreSQL Sequence độc lập kết hợp cơ chế Retry tự động để đảm bảo không bao giờ bị đụng độ mã số đơn.
- **EC-TX-02 (Người xử lý hiện tại bị xóa/nghỉ việc):** Hệ thống tự động chuyển giao đơn (`Fallback Assignee`) về cho Trưởng phòng ban quản lý hoặc Quản trị viên hệ thống để không làm tắc nghẽn luồng tiền.
