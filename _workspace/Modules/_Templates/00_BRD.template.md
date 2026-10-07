# [Tên_Module]: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** [Mô tả mục đích cốt lõi của module]
- **Phạm vi áp dụng:** [Các phòng ban, đối tượng hoặc phân hệ liên quan]
- **Chủ sở hữu nghiệp vụ (Business Owner):** [Tên/Vai trò]

## 2. Các Tác nhân & Vai trò (Actors & Permissions)
| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Requester (Người tạo)** | Nhân viên tạo đơn | Tạo mới, chỉnh sửa nháp, gửi duyệt, hủy đơn |
| **Approver (Người duyệt)** | Trưởng phòng / Quản lý | Xem xét, phê duyệt, từ chối, yêu cầu bổ sung |
| **Accountant / Purchaser** | Kế toán / Thu mua | Kiểm tra chứng từ, chi tiền, xác nhận thanh toán |
| **Admin** | Quản trị viên hệ thống | Cấu hình hạn mức, phân quyền, xem báo cáo tổng |

## 3. Danh sách Ca sử dụng (User Stories & Use Cases)
- **US-01:** Là một [Actor], Tôi muốn [Hành động], Để [Mục tiêu/Giá trị đạt được].
- **US-02:** Là một [Actor], Tôi muốn [Hành động], Để [Mục tiêu/Giá trị đạt được].

## 4. Luồng Nghiệp vụ Chuẩn (Standard Business Flow)
```mermaid
flowchart LR
    A[Khởi tạo Đơn] --> B[Gửi Duyệt]
    B --> C{Sếp duyệt?}
    C -->|Đồng ý| D[Kế toán / Thu mua xử lý]
    C -->|Từ chối| E[Đóng Đơn / Hoàn trả]
    D --> F[Hoàn tất Giao dịch]
```

## 5. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
- **BR-01 (Validate dữ liệu):** [Quy tắc kiểm tra số tiền, chứng từ bắt buộc...]
- **BR-02 (Hạn mức & Luồng duyệt):** [Nếu số tiền > X triệu, cần thêm ai duyệt...]
- **BR-03 (Khóa trạng thái):** [Khi đơn đã ở trạng thái Y, không được phép sửa dữ liệu...]

## 6. Các Trường hợp Lỗi & Ngoại lệ (Edge Cases & Failure Scenarios)
- **EC-01:** Khi người duyệt từ chối $\rightarrow$ Hệ thống ghi log lý do và gửi thông báo cho Requester.
- **EC-02:** Khi ngân sách không đủ $\rightarrow$ Hệ thống chặn gửi đơn và cảnh báo vượt hạn mức.
