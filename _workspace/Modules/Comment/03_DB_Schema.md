# Comment: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Các Thực thể Database
- **`Comment`**: `id`, `TransactionID`, `UserID`, `Content`, `ParentCommentID` (cho phép reply dạng thread), `Mentions` (jsonb).
