# Approval: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ & Bối cảnh Chiến lược (Business Overview)
- **Mục tiêu module:** Cổng Phê Duyệt Tập Trung (`Approval Central Hub`) là không gian làm việc chuyên biệt dành cho các cấp lãnh đạo và quản lý (Trưởng bộ phận, Giám đốc khối, Kế toán trưởng, CFO, CEO). Module giúp gom toàn bộ các yêu cầu cần duyệt từ khắp các phân hệ (`Payment`, `Advance`, `Request`, `Expense`, `Payroll`, `Budget`) về một giao diện duy nhất, hỗ trợ duyệt hàng loạt (Batch Approval), quản trị ma trận thẩm quyền đa chiều (`ApprovalTree`), và cơ chế ủy quyền phê duyệt thông minh (`ApprovalDelegation`).
- **Phạm vi áp dụng:** Áp dụng cho toàn bộ cấp quản lý có thẩm quyền phê duyệt chi tiêu trong toàn doanh nghiệp.
- **Chủ sở hữu nghiệp vụ:** Ban Giám đốc (CEO/CFO), Trưởng phòng Nhân sự & Quản trị Tổ chức.

---

## 2. Các Tác nhân & Ma trận Phân quyền (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Primary Approver (Người duyệt chính)** | Lãnh đạo phòng ban, Ban Giám đốc | Xem danh sách hồ sơ cần duyệt trong Hộp thư (Inbox), Phê duyệt, Từ chối, Yêu cầu chỉnh sửa, Ủy quyền duyệt cho cấp phó |
| **Delegate Approver (Người được ủy quyền)** | Cấp phó, Trợ lý được chỉ định | Nhận quyền duyệt thay trong khoảng thời gian ủy quyền có hiệu lực, thực thi duyệt trong hạn mức được phân quyền |
| **Accountant (Kế toán)** | Kiểm soát viên hồ sơ | Rà soát tính đầy đủ của hồ sơ trước khi trình lên các cấp quản lý cao hơn |
| **HR / System Admin** | Quản trị thẩm quyền | Cấu hình cây thẩm quyền phê duyệt (`ApprovalTree`), phân bổ chức danh duyệt (`ApprovalPosition`) và giám sát SLA duyệt |

---

## 3. Danh sách Ca sử dụng Chi tiết (Detailed User Stories & Use Cases)

- **US-APP-01 (Hộp thư Duyệt Tập Trung - Universal Approval Inbox):** Là một Giám đốc / Trưởng phòng, Tôi muốn truy cập vào 1 màn hình duy nhất để thấy tất cả các phiếu cần duyệt từ mọi phòng ban (thanh toán, tạm ứng, mua sắm, bảng lương), Để xử lý công việc nhanh chóng mà không cần chuyển đổi qua lại giữa 10 màn hình khác nhau.
- **US-APP-02 (Phê Duyệt Hàng Loạt - Batch Approval):** Là một Người duyệt bận rộn, Tôi muốn tích chọn nhiều đề xuất chi tiêu thông thường có giá trị nhỏ và bấm "Phê duyệt hàng loạt", Để tiết kiệm thời gian xử lý thủ công từng đơn lẻ.
- **US-APP-03 (Ủy Quyền Phê Duyệt Thông Minh - Approval Delegation):** Là một Người quản lý sắp đi công tác / nghỉ phép, Tôi muốn thiết lập ủy quyền duyệt cho Phó phòng trong khoảng thời gian từ ngày $A \rightarrow B$, Để quy trình vận hành và chi tiền của công ty không bị ách tắc khi tôi vắng mặt.
- **US-APP-04 (Cây Thẩm Quyền Đa Chiều - Matrix Approval Tree):** Là một CFO, Tôi muốn hệ thống tự động phân loại thẩm quyền duyệt theo ma trận: Số tiền $\times$ Phòng ban $\times$ Loại chi phí, Để đảm bảo các khoản chi lớn bắt buộc phải qua Ban Giám đốc, trong khi chi phí nhỏ chỉ cần Trưởng phòng duyệt.
- **US-APP-05 (Yêu Cầu Bổ Sung Chứng Từ & Trả Lại Đơn):** Là một Người duyệt, Tôi muốn trả lại đơn về cho người tạo kèm theo ghi chú chi tiết về chứng từ còn thiếu, Để nhân viên bổ sung kịp thời mà không cần hủy toàn bộ đơn.

---

## 4. Luồng Nghiệp vụ Chuẩn (Approval & Delegation Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Req as Nhân viên tạo đơn
    actor Del as Người được Ủy quyền (Delegatee)
    actor App as Người duyệt chính (Delegator)
    participant Sys as Hệ thống (Approval Hub + Workflow)

    Note over App, Sys: Thiết lập Ủy quyền: Từ ngày A đến ngày B cho Delegatee
    Req->>Sys: 1. Nộp đơn đề nghị thanh toán / tạm ứng
    Sys->>Sys: 2. Kiểm tra Cây thẩm quyền & Trạng thái Ủy quyền hiện tại
    
    alt Trong thời gian Ủy quyền
        Sys->>Del: 3a. Bắn thông báo giao việc vào Inbox của Người được ủy quyền
        Del->>Sys: 4a. Xem hồ sơ & Bấm "Phê duyệt (Duyệt thay)"
        Sys->>Sys: 5a. Ghi nhận lịch sử: "Duyệt bởi [Delegatee] theo Ủy quyền của [Delegator]"
    else Không có Ủy quyền (Bình thường)
        Sys->>App: 3b. Bắn thông báo giao việc vào Inbox của Người duyệt chính
        App->>Sys: 4b. Xem hồ sơ & Bấm "Phê duyệt"
    end

    Sys->>Sys: 6. Chuyển sang cấp duyệt tiếp theo hoặc Hoàn tất đơn
```

---

## 5. Quy tắc Nghiệp vụ Cốt lõi (Strict Business Rules)

1. **BR-APP-01 (Hiệu Lực Thời Gian Ủy Quyền):**
   - Phiếu ủy quyền (`ApprovalDelegation`) chỉ có hiệu lực khi: $\text{FromDate} \le \text{Thời điểm duyệt} \le \text{ToDate}$ và trạng thái ủy quyền là `ACTIVE`.
   - Hết thời gian trên, quyền phê duyệt tự động thu hồi về cho Người duyệt chính mà không cần thao tác thủ công.
2. **BR-APP-02 (Giới Hạn Thẩm Quyền Ủy Quyền):**
   - Người được ủy quyền không được phép duyệt các khoản tiền vượt quá hạn mức tối đa của Người ủy quyền (`MaxAmountLimit`).
   - Cấm ủy quyền bắc cầu (Người được ủy quyền không được phép tiếp tục ủy quyền cho người thứ 3).
3. **BR-APP-03 (Bắt Buộc Nhập Lý Do Khi Từ Chối / Trả Lại):**
   - Bất kỳ thao tác Từ chối (`REJECT`) hoặc Trả lại (`RETURN_FOR_UPDATE`) đều bắt buộc phải nhập tối thiểu 10 ký tự lý do giải trình.
4. **BR-APP-04 (Theo dõi Thời Gian Xử Lý - SLA Monitoring):**
   - Mỗi cấp duyệt có thời gian SLA tiêu chuẩn (mặc định 24h làm việc). Nếu quá hạn, hệ thống tự động gửi email nhắc nhở hoặc kích hoạt cơ chế chuyển tiếp cấp trên (Escalation).

---

## 6. Xử lý Ngoại lệ & Kịch bản Rủi ro (Edge Cases)
- **EC-APP-01 (Hủy ủy quyền khẩn cấp):** Người duyệt chính có thể bấm "Thu hồi ủy quyền ngay lập tức" bất kỳ lúc nào để lấy lại toàn bộ quyền kiểm soát.
- **EC-APP-02 (Tự duyệt đơn của chính mình - Self-Approval Prevention):** Hệ thống nghiêm cấm người quản lý tự phê duyệt các đơn chi tiêu/tạm ứng do chính mình tạo ra. Đơn của Quản lý bắt buộc phải được chuyển thẳng lên cấp trên trực tiếp phê duyệt.
