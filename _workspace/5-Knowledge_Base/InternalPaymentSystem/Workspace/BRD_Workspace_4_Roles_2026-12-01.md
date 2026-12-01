# BRD — 4 Workspace theo Vai trò & Phân quyền Phê duyệt

> **Phạm vi:** `workspace-4-roles` | **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. 4 Workspace chính
1. **Requester (`/workspace/requester`):** Lập & theo dõi `Request`, `Advance`, `Payment` của cá nhân.
2. **Approval (`/workspace/approval`):** Hộp thư duyệt (`ApprovalInbox`) theo `ApprovalTree` & ủy quyền (`ApprovalDelegation`).
3. **Accountant (`/workspace/accountant`):** Giải ngân tạm ứng, đối soát hoàn ứng, hạch toán thanh toán.
4. **CFO / Purchasing (`/workspace/cfo`, `/workspace/purchasing`):** Giám sát ngân sách 5-Bucket, duyệt vượt hạn mức, mua sắm.

## 2. Cấu hình tập trung `WORKSPACE_SETTINGS`
- Toàn bộ cấu hình hiển thị trạng thái theo thẻ trên 4 Workspace được lưu tại **1 key duy nhất** `WORKSPACE_SETTINGS` trong `SystemConfig` (cache TTL 30s, fallback về manifest tĩnh `WorkspaceRegistryService`).
