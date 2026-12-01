# Hướng dẫn Sử dụng — Internal Payment System (`v1.71.0`)

## Mục lục theo Module
1. [01_Budget_5_Bucket_Guide.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/5-Knowledge_Base/InternalPaymentSystem/UserGuide/01_Budget_5_Bucket_Guide.md) — Quản lý Ngân sách 5-Bucket, Điều chỉnh & Chuyển quỹ
2. [02_Request_Payment_Payroll_Guide.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/5-Knowledge_Base/InternalPaymentSystem/UserGuide/02_Request_Payment_Payroll_Guide.md) — Tờ trình (`Request`), 4 loại Thanh toán (`Payment`) & Bảng lương (`Payroll`)
3. [03_Advance_Clearing_Refund_Guide.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/5-Knowledge_Base/InternalPaymentSystem/UserGuide/03_Advance_Clearing_Refund_Guide.md) — Tạm ứng (`Advance`), Hoàn ứng & Hoàn tiền mặt (`AdvanceRefund`)
4. [04_Workflow_v2_Designer_Guide.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/5-Knowledge_Base/InternalPaymentSystem/UserGuide/04_Workflow_v2_Designer_Guide.md) — Thiết kế Quy trình duyệt & Kéo thả **5 Rổ tiền (`SemanticStage`)**
5. [05_Admin_RBAC_i18n_Guide.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/5-Knowledge_Base/InternalPaymentSystem/UserGuide/05_Admin_RBAC_i18n_Guide.md) — Phân quyền RBAC, Đa ngôn ngữ (`vi`/`en`) & Dữ liệu mẫu

---

## Khởi tạo lần đầu (`/vi/setup`) & 4 Workspace theo Vai trò
- **Lần đầu chạy hệ thống trên DB trống:** Mở `/vi/setup` để tạo tài khoản Admin đầu tiên. Hệ thống tự động nạp sẵn Roles, Menus, Workflows và 2 bộ ngôn ngữ (`vi`, `en`).
- **4 Workspace chính:**
  - **Requester (`/workspace/requester`):** Tạo & theo dõi Tờ trình, Tạm ứng, Thanh toán.
  - **Approval (`/workspace/approval`):** Hộp thư duyệt hồ sơ, hỗ trợ ủy quyền (`Delegation`).
  - **Accountant (`/workspace/accountant`):** Chi tiền tạm ứng, đối soát hoàn ứng, hạch toán thanh toán.
  - **CFO / Purchasing (`/workspace/cfo`, `/workspace/purchasing`):** Giám sát ngân sách 5-Bucket và duyệt vượt hạn mức.
