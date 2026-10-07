# Budget: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Quản lý toàn diện vòng đời ngân sách doanh nghiệp: Khởi tạo ngân sách hàng năm/quý/tháng, phân bổ ngân sách cho từng phòng ban, kiểm soát hạn mức chi tiêu thời gian thực (Real-time Budget Checking), điều chuyển ngân sách (Budget Transfer), điều chỉnh ngân sách (Budget Adjustment), và cơ chế Giữ quỹ / Trừ quỹ (Hold & Commit) liên kết với luồng Thanh toán và Tạm ứng.
- **Phạm vi áp dụng:** Toàn bộ phòng ban và các phân hệ giao dịch (`Payment`, `Advance`, `Expense`, `Payroll`).
- **Chủ sở hữu nghiệp vụ:** Ban Giám đốc (CFO/CEO), Kế toán trưởng, và Quản lý phòng ban (Budget Owners).

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)
| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **CFO / Director** | Ban Giám đốc Tài chính | Phê duyệt ngân sách năm, duyệt điều chuyển ngân sách vượt hạn mức, thiết lập chính sách vượt ngân sách (Over-budget Policy) |
| **Accountant (Kế toán)** | Kế toán quản trị ngân sách | Khởi tạo kỳ ngân sách, phân bổ ngân sách cho phòng ban, đối soát (Reconcile), xử lý điều chuyển/điều chỉnh |
| **Budget Owner** | Trưởng phòng / Chủ tài khoản | Quản lý hạn mức phòng ban, theo dõi số dư khả dụng, lập yêu cầu điều chuyển ngân sách giữa các hạng mục |
| **Requester** | Nhân viên tạo đề xuất | Chọn mã ngân sách khi tạo yêu cầu thanh toán/tạm ứng, kiểm tra số dư còn lại |

---

## 3. Luồng Nghiệp vụ Chuẩn (Standard Business Flows)

### 3.1 Vòng đời Ngân sách (Budget Lifecycle)
```mermaid
flowchart LR
    A[Lập Kế hoạch Ngân sách] --> B[Phân bổ cho Phòng ban]
    B --> C[Kích hoạt Kỳ Ngân sách]
    C --> D[Giao dịch Chi tiêu: Hold -> Commit]
    D --> E[Đối soát & Báo cáo Real-time]
    E --> F[Đóng kỳ / Chuyển số dư sang kỳ mới]
```

### 3.2 Cơ chế Giữ Quỹ & Trừ Quỹ (Hold & Commit Lifecycle)
```mermaid
sequenceDiagram
    autonumber
    participant App as Giao dịch (Payment/Advance)
    participant Budget as Budget Engine
    participant DB as PostgreSQL DB

    App->>Budget: Yêu cầu Giữ quỹ (Hold Request)
    Budget->>DB: Check số dư khả dụng >= Số tiền yêu cầu
    alt Số dư Đủ
        Budget->>DB: Tăng HoldAmount, Giảm AvailableAmount, Tạo BudgetTransaction (PENDING)
        Budget-->>App: Giữ quỹ thành công
        Note over App: Luồng duyệt diễn ra...
        alt Đơn được Duyệt & Thanh toán
            App->>Budget: Xác nhận Trừ quỹ (Commit Request)
            Budget->>DB: Giảm HoldAmount, Tăng SpentAmount, Cập nhật Transaction (COMMITTED)
        else Đơn bị Từ chối / Hủy
            App->>Budget: Hủy Giữ quỹ (Cancel Hold)
            Budget->>DB: Giảm HoldAmount, Tăng AvailableAmount, Hủy Transaction
        end
    else Không đủ số dư
        Budget-->>App: Báo lỗi vượt ngân sách (Theo Over-budget Policy)
    end
```

---

## 4. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-BUDGET-01 (Công thức Cân bằng Ngân sách):**
   $$\text{TotalAllocated} = \text{AvailableAmount} + \text{HoldAmount} + \text{SpentAmount}$$
2. **BR-BUDGET-02 (Chính sách Vượt Ngân sách - Over-budget Policy):**
   - `STRICT_BLOCK`: Chặn cứng, không cho tạo/duyệt giao dịch nếu số dư khả dụng không đủ.
   - `WARN_ALLOW`: Cảnh báo màu vàng cho người duyệt nhưng vẫn cho phép gửi duyệt.
   - `SPECIAL_APPROVAL`: Tự động nâng cấp luồng duyệt lên cấp CFO/CEO nếu vượt ngân sách.
3. **BR-BUDGET-03 (Điều chuyển Ngân sách - Budget Transfer):**
   - Chỉ được điều chuyển giữa các ngân sách cùng loại tiền tệ (`currency`).
   - Ngân sách nguồn phải có đủ `AvailableAmount` $\ge$ số tiền cần chuyển.
4. **BR-BUDGET-04 (Cây phê duyệt - Budget Approval Tree):**
   - Phân cấp thẩm quyền duyệt theo ma trận: Phòng ban $\times$ Hạn mức số tiền.

---

## 5. Các Trường hợp Ngoại lệ (Edge Cases)
- **EC-01 (Tranh chấp Giao dịch Đồng thời - Race Condition):** Hai nhân viên cùng gửi yêu cầu chi 6 triệu trên ngân sách còn 10 triệu. Hệ thống sử dụng Pessimistic Locking (`SELECT FOR UPDATE`) để đảm bảo không bị âm ngân sách.
- **EC-02 (Hủy đơn sau khi đã Giữ quỹ):** Nếu đơn thanh toán bị từ chối ở bất kỳ bước nào, hệ thống tự động hoàn trả số tiền từ `HoldAmount` về `AvailableAmount`.
