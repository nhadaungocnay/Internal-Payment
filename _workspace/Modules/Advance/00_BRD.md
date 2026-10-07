# Advance: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Quản lý toàn diện quy trình xin tạm ứng kinh phí công tác, mua sắm vật tư khẩn cấp, giải ngân tạm ứng và theo dõi công nợ tạm ứng của từng nhân viên cho đến khi hoàn ứng toàn bộ (qua cấn trừ hóa đơn thực chi hoặc hoàn tiền mặt/khấu trừ lương).
- **Phạm vi áp dụng:** Toàn bộ nhân viên và phòng ban trong công ty. Liên kết chặt chẽ với các phân hệ `Budget` (tạm giữ ngân sách), `Payment` (cấn trừ), `Payroll` (khấu trừ lương), và `Workflow` (phê duyệt).
- **Chủ sở hữu nghiệp vụ:** Kế toán trưởng, Kế toán thanh toán & công nợ, Giám đốc tài chính (CFO).

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Requester (Người xin tạm ứng)** | Nhân viên cần tạm ứng kinh phí | Tạo phiếu xin tạm ứng, nhập số tiền dự kiến (`AdvanceAmount`), chọn ngày cam kết hoàn ứng (`ExpectedClearingDate`), theo dõi dư nợ |
| **Department Head (Trưởng phòng)** | Quản lý phê duyệt cấp 1 | Kiểm tra tính cần thiết và kế hoạch công tác/mua sắm, duyệt đơn trong hạn mức |
| **Accountant (Kế toán công nợ)** | Kiểm tra & Quản lý dư nợ | Kiểm tra lịch sử công nợ tạm ứng cũ của nhân viên, đối chiếu ngân sách phòng ban, phê duyệt hồ sơ |
| **Cashier (Thủ quỹ)** | Giải ngân tạm ứng | Chi tiền mặt hoặc thực hiện ủy nhiệm chi ngân hàng, xác nhận ngày giải ngân thực tế |
| **HR / Payroll Officer** | Nhân sự & Tính lương | Tiếp nhận yêu cầu khấu trừ lương đối với các khoản tạm ứng quá hạn không hoàn ứng |

---

## 3. Luồng Nghiệp vụ Chuẩn (Standard Advance & Refund Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Req as Requester (Nhân viên)
    actor App as Approver (Trưởng phòng)
    actor Acc as Accountant (Kế toán)
    actor Cashier as Cashier (Thủ quỹ)
    participant Sys as Hệ thống (Advance + Workflow + Budget)

    Req->>Sys: 1. Tạo Phiếu Tạm Ứng (Nhập Số tiền, Lý do, Hạn hoàn ứng)
    Req->>Sys: 2. Bấm "Gửi Duyệt"
    Sys->>Sys: 3. Khởi tạo Workflow Node & Tạm giữ ngân sách (Budget Hold)
    
    App->>Sys: 4. Trưởng phòng phê duyệt
    Acc->>Sys: 5. Kế toán kiểm tra hạn mức & duyệt chi
    
    Cashier->>Sys: 6. Thủ quỹ giải ngân (Chuyển khoản/Tiền mặt)
    Sys->>Sys: 7. Trạng thái Advance đổi thành DISBURSED (Bắt đầu tính dư nợ)
    
    Note over Req, Sys: Nhân viên thực hiện công việc và tiến hành Hoàn ứng...
    alt Hoàn ứng qua Hóa đơn Chi thực tế (Cấn trừ qua Payment)
        Req->>Sys: 8a. Tạo Đề nghị Thanh toán (Tích chọn AdvanceClearing)
        Sys->>Sys: 8b. Cập nhật ClearingAmount, Giảm RemainingClearingAmount
    else Hoàn ứng bằng Tiền mặt / Chuyển khoản (AdvanceRefund)
        Req->>Sys: 9a. Tạo Phiếu Hoàn Ứng (AdvanceRefund) nộp lại tiền thừa
        Cashier->>Sys: 9b. Thủ quỹ xác nhận thu tiền -> Giảm RemainingClearingAmount
    else Quá hạn hoàn ứng (Salary Deduction)
        Acc->>Sys: 10a. Đẩy khoản nợ sang Payroll -> Khấu trừ trực tiếp vào lương tháng
    end
    
    Sys->>Sys: 11. Khi RemainingClearingAmount = 0 -> Đóng phiếu Tạm ứng (CLOSED)
```

---

## 4. Cơ chế Hoàn Ứng & 3 Phương thức Thu hồi (Refund Methods)

Khi công việc hoàn tất, số tiền tạm ứng bắt buộc phải được cấn trừ hoặc thu hồi theo 1 trong 3 phương thức:

1. **Cấn trừ qua Phiếu Thanh toán (`Payment Clearing`):**
   - Nhân viên nộp hóa đơn chứng từ thực tế. Hệ thống cấn trừ số tiền chi thật vào khoản tạm ứng.
2. **Nộp lại Tiền mặt / Chuyển khoản Ngân hàng (`CASH` / `BANK`):**
   - Áp dụng khi nhân viên chi tiêu không hết tiền tạm ứng $\rightarrow$ Tạo phiếu `AdvanceRefund` và nộp lại tiền thừa cho thủ quỹ.
3. **Khấu trừ vào Bảng Lương (`SALARY_DEDUCTION`):**
   - Áp dụng khi nhân viên quá hạn cam kết (`ExpectedClearingDate`) mà không nộp chứng từ $\rightarrow$ Kế toán kích hoạt khấu trừ tự động vào kỳ lương gần nhất.

---

## 5. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-ADV-01 (Công thức Cân bằng Dư nợ Tạm ứng):**
   $$\text{AdvanceAmount} = \text{ClearingAmount} + \text{RemainingClearingAmount}$$
   - `ClearingAmount`: Tổng số tiền đã được cấn trừ hoặc đã hoàn trả.
   - `RemainingClearingAmount`: Dư nợ tạm ứng còn lại phải thanh toán.
2. **BR-ADV-02 (Chính sách Chặn Tạm ứng Nợ cũ):**
   - Nhân viên đang có $\ge 2$ phiếu tạm ứng quá hạn cam kết (`ExpectedClearingDate` < ngày hiện tại) sẽ bị hệ thống **chặn không cho tạo mới phiếu tạm ứng**, trừ khi có phê duyệt ngoại lệ từ CFO.
3. **BR-ADV-03 (Thời hạn Hoàn ứng Tiêu chuẩn):**
   - Mặc định thời hạn hoàn ứng không quá 30 ngày kể từ ngày giải ngân (hoặc tối đa 7 ngày sau khi kết thúc chuyến công tác).
4. **BR-ADV-04 (Tạm giữ Ngân sách - Budget Hold):**
   - Khi phiếu tạm ứng được duyệt giải ngân, số tiền `AdvanceAmount` được tạm giữ trong ngân sách phòng ban (`hold_amount`) để đảm bảo không bị thâm hụt quỹ.

---

## 6. Các Trường hợp Ngoại lệ & Xử lý Lỗi (Edge Cases)
- **EC-ADV-01 (Chi thực tế vượt tiền tạm ứng):** Nhân viên tạm ứng 10 triệu nhưng chi thật 12 triệu $\rightarrow$ Phiếu tạm ứng được cấn trừ hết 10 triệu (`RemainingClearingAmount = 0`), và công ty tạo lệnh thanh toán chi thêm 2 triệu cho nhân viên.
- **EC-ADV-02 (Nhân viên nghỉ việc khi còn dư nợ):** Hệ thống tự động cảnh báo công nợ tồn đọng trên Dashboard Nhân sự để khấu trừ vào quyết toán thôi việc.
