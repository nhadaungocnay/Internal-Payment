# KẾ HOẠCH TRIỂN KHAI V2.0.0 (Workflow Engine & Sandbox Execution)

- **Role:** Backend Engineer
- **Mục tiêu:** Xây dựng hệ thống điều hướng State Machine kết hợp với Sandbox để thực thi mã động JS. Biến hệ thống thành một Platform linh hoạt.

## Các công việc:
1. Thiết lập thư mục `backend/src/workflow/` và `backend/src/sandbox/`.
2. Cài đặt thư viện `isolated-vm` (hoặc cấu hình native `vm`).
3. Xây dựng lõi `SandboxService` đọc code từ `WorkflowScriptRegistry`.
4. Xây dựng `WorkflowEngineService` điều hướng Transition.
5. Viết API Test thực thi mã động.
