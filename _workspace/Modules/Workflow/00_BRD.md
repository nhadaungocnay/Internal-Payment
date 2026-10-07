# Workflow: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** "Bộ não" tự động hóa và điều phối luồng phê duyệt động toàn hệ thống. Workflow Engine cho phép doanh nghiệp cấu hình linh hoạt các ma trận duyệt (Matrix Approval), rẽ nhánh điều kiện tự động (Condition Branching dựa trên số tiền, phòng ban, loại chi phí), và tự động kích hoạt các hành vi nghiệp vụ ngầm (Action Executors: Giữ ngân sách, Trừ quỹ, Bắn thông báo, Cấn trừ công nợ, Cập nhật trạng thái đơn).
- **Phạm vi áp dụng:** Điều phối trạng thái cho toàn bộ 100% các phân hệ giao dịch (`Payment`, `Advance`, `Request`, `Expense`, `Payroll`, `Budget`).
- **Chủ sở hữu nghiệp vụ:** Ban Giám đốc (CFO/CEO), Quản trị viên Hệ thống (System Admin), Bộ phận Kiểm soát Nội bộ.

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **System Admin** | Quản trị quy trình | Thiết lập State Machine, định nghĩa các bước duyệt (`WorkflowStatus`), vẽ sơ đồ chuyển trạng thái (`WorkflowStatusTransition`), cấu hình điều kiện rẽ nhánh và gắn Action Executors |
| **Approver (Người duyệt)** | Người phê duyệt nghiệp vụ | Xem danh sách việc cần duyệt, thực thi hành động (Phê duyệt, Từ chối, Yêu cầu chỉnh sửa, Chuyển tiếp) |
| **Delegate Approver** | Người được ủy quyền | Thực hiện duyệt thay trong khoảng thời gian ủy quyền có hiệu lực |
| **Audit Officer** | Kiểm toán nội bộ | Xem toàn bộ lịch sử vết duyệt (`WorkflowHistory`), thời gian phản hồi (SLA) và lý do từ chối |

---

## 3. Kiến trúc Động cơ Luồng Duyệt (Workflow Engine Mechanics)

```mermaid
flowchart TD
    subgraph Trigger["1. Kích hoạt Sự kiện (Event Trigger)"]
        A["Người dùng nộp đơn (Payment/Advance/Request/Payroll)"] --> B["WorkflowEngine.startProcess()"]
    end

    subgraph StateMachine["2. State Machine & Condition Branching"]
        B --> C["Node Hiện Tại (Current Status)"]
        C --> D{"Đánh giá Điều kiện Rẽ nhánh (Validators)"}
        D -->|Số tiền <= 10 triệu| E["Node: Trưởng phòng Duyệt"]
        D -->|Số tiền > 10 triệu & <= 100 triệu| F["Node: Kế toán trưởng Duyệt"]
        D -->|Số tiền > 100 triệu hoặc Vượt NS| G["Node: CFO / CEO Duyệt"]
    end

    subgraph Actions["3. Thực thi Tự động (Action Executors)"]
        E & F & G -->|Khi bấm Duyệt| H["Workflow Executor Factory"]
        H --> E1["budget-hold.executor (Giữ quỹ)"]
        H --> E2["payment-advance-clearing.executor (Cấn trừ nợ)"]
        H --> E3["payment-budget-commit.executor (Trừ quỹ thật)"]
        H --> E4["fire-event.executor (Bắn Notification & Email)"]
    end

    subgraph Complete["4. Hoàn tất & Ghi vết"]
        H --> I["Cập nhật Trạng thái Đích"]
        I --> J["Ghi sổ nhật ký WorkflowHistory"]
    end
```

---

## 4. Danh mục 28 Action Executors Tự động Hóa (Key Automation Executors)

| Nhóm Executor | Tên Executor Class | Hành vi Tự động Kích hoạt |
| :--- | :--- | :--- |
| **Ngân sách (Budget)** | `budget-hold.executor` | Tạm giữ ngân sách khi đơn được nộp vào luồng duyệt |
| | `budget-commit.executor` | Trừ thật số tiền vào ngân sách đã chi khi đơn hoàn tất |
| | `budget-cancel.executor` | Giải phóng ngân sách tạm giữ khi đơn bị từ chối hoặc hủy |
| | `budget-transfer.executor` | Thực thi chuyển tiền giữa 2 quỹ khi phiếu điều chuyển được duyệt |
| | `budget-adjust.executor` | Tăng/giảm hạn mức ngân sách khi phiếu điều chỉnh được duyệt |
| **Thanh toán (Payment)** | `payment-advance-clearing.executor` | Tự động cấn trừ số dư tạm ứng của nhân viên |
| | `payment-profile-update.executor` | Cập nhật lũy kế số tiền đã thanh toán của hợp đồng |
| | `payment-budget-commit.executor` | Trừ ngân sách kết hợp 2 nguồn `Reserved` + `Available` |
| **Bảng lương (Payroll)** | `payroll-budget-commit.executor` | Trừ quỹ lương tháng vào ngân sách nhân sự |
| | `payroll-budget-hold.executor` | Tạm giữ ngân sách dự kiến chi lương |
| **Tạm ứng (Advance)** | `advance-refund-approve.executor` | Xác nhận hoàn tiền mặt/bank và trừ dư nợ tạm ứng |
| **Sự kiện (Events)** | `fire-event.executor` | Bắn thông báo In-app, Email, Webhook cho người liên quan |
| | `assign-to-field.executor` | Tự động gán quyền duyệt cho User theo trường dữ liệu động |

---

## 5. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-WF-01 (Tính Bất biến của Lịch sử Duyệt - Immutable Audit Log):**
   - Mọi hành động duyệt, từ chối, ủy quyền đều bắt buộc ghi vào bảng `WorkflowHistory` kèm `timestamp`, `userId`, `action`, `comment` và `metadata`. Dữ liệu này **tuyệt đối không thể xóa hay sửa đổi**.
2. **BR-WF-02 (Cơ chế Chặn Rẽ nhánh Sai - Strict Transition Validation):**
   - Một bản ghi chỉ được phép chuyển từ trạng thái $A \rightarrow B$ nếu tồn tại cấu hình hợp lệ trong `WorkflowStatusTransition`. Bất kỳ lệnh chuyển trạng thái trái phép nào đều bị chặn ngay tại Engine.
3. **BR-WF-03 (Tự động Rollback khi Executor Thất bại):**
   - Nếu trong quá trình duyệt, một Action Executor bị lỗi (ví dụ: `budget-commit.executor` thất bại do ngân sách bị khóa) $\rightarrow$ Toàn bộ thao tác duyệt bị Rollback, đơn giữ nguyên trạng thái cũ và báo lỗi rõ ràng cho người duyệt.

---

## 6. Các Trường hợp Ngoại lệ (Edge Cases)
- **EC-WF-01 (Vòng lặp Duyệt Vô tận - Cyclic Deadlock):** Engine có thuật toán kiểm tra chu trình (Cycle Detection), chặn không cho Admin cấu hình luồng duyệt quay vòng vô tận.
- **EC-WF-02 (Người duyệt nghỉ việc / vắng mặt):** Tự động kích hoạt cơ chế chuyển tiếp cấp trên (Escalation Rule) nếu đơn nằm chờ quá thời gian SLA quy định.
