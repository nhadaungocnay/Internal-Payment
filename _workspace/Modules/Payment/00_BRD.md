# Payment: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Phân hệ cốt lõi quản lý toàn bộ quy trình đề nghị thanh toán, kiểm tra chứng từ, phê duyệt chi tiền và đối soát công nợ. Module hỗ trợ 4 loại hình thanh toán chuẩn doanh nghiệp, tích hợp cơ chế phân bổ nguồn vốn (từ ngân sách đã tạm giữ trước hoặc từ ngân sách khả dụng), và cơ chế cấn trừ tạm ứng (Advance Clearing).
- **Phạm vi áp dụng:** Toàn bộ công ty, các phòng ban phát sinh chi tiêu và liên kết chặt chẽ với các phân hệ `Request`, `Advance`, `Budget`, `Workflow`, `Transaction`.
- **Chủ sở hữu nghiệp vụ:** Giám đốc Tài chính (CFO), Kế toán trưởng, Kế toán thanh toán, và Thủ quỹ.

---

## 2. Phân loại 4 Loại hình Thanh toán (4 Core Payment Types)

| Loại hình Thanh toán (`PaymentType`) | Bản chất Nghiệp vụ | Luồng Dữ liệu & Nguồn Ngân sách |
| :--- | :--- | :--- |
| **`CONTRACT_FROM_REQUEST`** | Thanh toán theo Hợp đồng xuất phát từ Đề xuất Mua sắm (`Request`) | Đã có ngân sách tạm giữ trước từ bước Request (`AmountFromReserved`). Kế toán kiểm tra đối chiếu hợp đồng và tiến độ giao hàng trước khi chi. |
| **`ONE_OFF_PURCHASE`** | Mua sắm đơn lẻ, không qua hợp đồng dài hạn | Tiêu thụ trực tiếp từ ngân sách khả dụng (`AmountFromAvailable`) hoặc kết hợp tạm giữ ngắn hạn. Cần hóa đơn/chứng từ hợp lệ. |
| **`DIRECT_EXPENSE`** | Chi phí trực tiếp phát sinh đột xuất (Tiếp khách, taxi, xăng xe, công tác phí) | Nhân viên chi trước rồi đề nghị thanh toán lại. Tiêu thụ trực tiếp từ ngân sách khả dụng của phòng ban. |
| **`CONTRACT_DIRECT`** | Thanh toán Hợp đồng trực tiếp (Không qua bước Request sơ cấp) | Áp dụng cho các hợp đồng dịch vụ định kỳ (Thuê văn phòng, Internet, Điện thoại, Dịch vụ phần mềm). |

---

## 3. Các Tác nhân & Quyền hạn (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Requester (Người tạo)** | Nhân viên / Cán bộ lập đề nghị | Tạo mới phiếu thanh toán, chọn loại hình thanh toán, đính kèm hóa đơn/hợp đồng, chọn cấn trừ tạm ứng, gửi duyệt, hủy phiếu nháp |
| **Department Head (Trưởng phòng)** | Quản lý phê duyệt cấp 1 | Kiểm tra tính hợp lý của chi tiêu, phê duyệt hoặc từ chối đề xuất trong thẩm quyền hạn mức |
| **Accountant (Kế toán thanh toán)** | Kiểm tra chứng từ & Phân bổ nguồn | Kiểm tra tính hợp pháp của hóa đơn VAT, rà soát mã chi phí (`ExpenseID`), xác định số tiền thực duyệt (`AccountantAmount`), phân bổ nguồn trừ quỹ (`Reserved` vs `Available`) |
| **CFO / Director (Ban Giám đốc)** | Phê duyệt chi cấp cao | Phê duyệt các khoản thanh toán vượt hạn mức, duyệt chi lô hoặc các khoản phát sinh ngoài kế hoạch |
| **Cashier (Thủ quỹ / Kế toán ngân hàng)** | Thực hiện chi tiền | Thực hiện lệnh chuyển khoản / chi tiền mặt, xác nhận ngày chi thực tế (`ExpectedPaymentDate`), kích hoạt hạch toán dòng tiền |

---

## 4. Luồng Nghiệp vụ Chuẩn (Standard Payment Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Req as Requester (Nhân viên)
    actor Acc as Accountant (Kế toán)
    actor App as Approver (Trưởng phòng/CFO)
    actor Cashier as Cashier (Thủ quỹ)
    participant Sys as Hệ thống (Payment + Workflow + Budget)

    Req->>Sys: 1. Tạo Phiếu Thanh Toán (Chọn PaymentType, Đính kèm Hóa đơn, Nhập Detail)
    Req->>Sys: 2. Bấm "Gửi Duyệt"
    Sys->>Sys: 3. Khởi tạo Workflow Node (Trạng thái: PENDING_ACCOUNTANT_CHECK)
    
    Acc->>Sys: 4. Kế toán kiểm tra chứng từ & nhập AccountantAmount
    Acc->>Sys: 5. Kế toán xác định nguồn trừ: Reserved vs Available
    Acc->>Sys: 6. Kế toán xác nhận chuyển tiếp (Forward to Approver)
    
    App->>Sys: 7. Người duyệt xem xét và bấm "Phê duyệt (Approve)"
    Sys->>Sys: 8. Workflow chuyển trạng thái: APPROVED -> PENDING_PAYMENT
    
    Cashier->>Sys: 9. Thủ quỹ chi tiền & Bấm "Xác nhận Chi tiền (Execute Payment)"
    Sys->>Sys: 10. Trừ ngân sách thật (Budget Commit), Cấn trừ Tạm ứng (nếu có), Tạo Transaction Sổ cái
    Sys-->>Req: 11. Thông báo Hoàn tất Thanh toán (PAID)
```

---

## 5. Cơ chế Cấn trừ Tạm ứng (Advance Clearing Mechanism)
- Khi nhân viên đi công tác đã nhận tiền tạm ứng từ trước (`AdvanceID`), khi thanh toán chi phí thực tế:
- Tích chọn **`AdvanceClearingTransaction = true`**.
- Hệ thống sẽ liên kết danh sách các khoản tạm ứng (`Advances`) và tính toán số tiền chênh lệch:
  - Nếu $\text{Chi phí thực tế} > \text{Số tiền tạm ứng} \rightarrow$ Công ty chi trả thêm phần thiếu cho nhân viên.
  - Nếu $\text{Chi phí thực tế} < \text{Số tiền tạm ứng} \rightarrow$ Nhân viên phải hoàn trả lại tiền thừa vào quỹ công ty (`AdvanceRefund`).

---

## 6. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-PAY-01 (Đối chiếu Số tiền Nhân viên vs Kế toán):**
   - Nhân viên nhập `EmployeeAmount`. Kế toán có quyền điều chỉnh `AccountantAmount` (sau khi trừ các chi phí không hợp lệ). Số tiền thực chi tính theo `AccountantTotalAmount`.
2. **BR-PAY-02 (Quy tắc Phân bổ Nguồn vốn Ngân sách):**
   $$\text{TotalAmount} = \text{TotalReservedConsumed} + \text{TotalAvailableConsumed}$$
   - `TotalReservedConsumed`: Trừ vào số tiền ngân sách đã được giữ từ bước Yêu cầu Mua sắm (`Request`).
   - `TotalAvailableConsumed`: Trừ trực tiếp vào số dư khả dụng còn lại của kỳ ngân sách phòng ban.
3. **BR-PAY-03 (Quản lý Hồ sơ Hợp đồng - PaymentProfile):**
   - Đối với thanh toán theo hợp đồng nhiều đợt, hệ thống theo dõi:
     $$\text{RemainingAmount} = \text{TotalAmount} - \text{PaidAmount}$$
   - Không cho phép thanh toán vượt quá giá trị còn lại của hợp đồng.
4. **BR-PAY-04 (Khóa dữ liệu sau phê duyệt):**
   - Khi đơn đã chuyển sang trạng thái duyệt cấp quản lý hoặc đã chi tiền, nhân viên không được quyền sửa xóa chứng từ.

---

## 7. Các Trường hợp Ngoại lệ & Xử lý Lỗi (Edge Cases)
- **EC-PAY-01 (Từ chối thanh toán ở bước Kế toán):** Kế toán từ chối do hóa đơn bất hợp pháp $\rightarrow$ Hệ thống giải phóng toàn bộ số tiền đang giữ (nếu có) và trả về trạng thái `REJECTED` kèm lý do.
- **EC-PAY-02 (Hủy đơn sau khi đã duyệt):** Nếu phát hiện sai sót trước khi thủ quỹ chi tiền $\rightarrow$ Cần luồng Hủy đặc biệt (Cancel Workflow) có xác nhận của CFO để thu hồi lệnh chi.
