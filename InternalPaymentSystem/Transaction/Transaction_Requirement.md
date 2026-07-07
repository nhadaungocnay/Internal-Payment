# YÊU CẦU CHI TIẾT: MODULE TRANSACTION (ĐỒ THỊ DÒNG TIỀN)
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Quản lý Node trừu tượng trung tâm, cung cấp: Centralized State Controller, Unified Search Engine, và Graph Database (DAG) cho đồ thị dòng tiền toàn hệ thống.

---

## 2. YÊU CẦU CHỨC NĂNG

### FR-TXN-01: TransactionTypeCategory (Điều phối Frontend)
- Bảng cấu hình nhóm loại giao dịch: `REQUEST`, `PAYMENT`, `ADVANCE`, `BUDGET_OPS`.
- API `GET /api/v1/transaction-types?categoryCode=X` trả về danh sách TransactionType thuộc nhóm đó.
- Frontend gọi API này khi user bấm "Tạo mới" → Hiển thị Modal chọn loại (VD: CAPEX, OPEX, Travel).

### FR-TXN-02: TransactionType (Bộ não điều phối)
- Mỗi TransactionType gồm: `Code`, `Name`, `CurrentSEQ`, `IncrementSEQ`, `Prefix`, `WorkflowID`, `CategoryID`.
- Tự sinh mã số tuần tự: `TransactionSEQ = Prefix + padStart(CurrentSEQ, 5, '0')`. VD: `REQ-00001`.
- Gắn cứng `WorkflowID`: Khi tạo chứng từ thuộc loại nào, hệ thống tự biết chạy quy trình gì.
- Admin PHẢI có giao diện CRUD TransactionType (Seed Data cho hệ thống ban đầu).

### FR-TXN-03: Transaction Node (Bộ não trung tâm)
- Mỗi chứng từ (Request, Payment, Advance, BudgetTransfer) khi được tạo → Sinh 1 Transaction Node.
- Bảng Transaction lưu:
  - `SEQ`, `TransactionSEQ` (Mã hiển thị).
  - `ReferenceID` (FK → Chứng từ gốc).
  - `Title` (Trích yếu, copy từ chứng từ).
  - `StatusID/Code/Name` (Trạng thái tập trung).
  - `WorkflowID` (Quy trình đang chạy).
- **TUYỆT ĐỐI** không chứa Amount (Thin Node principle).

### FR-TXN-04: SEQ Generator (Sinh mã số — Pessimistic Lock)
- Khi tạo Node, Backend PHẢI:
  1. Lock dòng TransactionType tương ứng (`SELECT FOR UPDATE`).
  2. Tăng `CurrentSEQ += IncrementSEQ`.
  3. Sinh `TransactionSEQ`.
  4. Lưu cùng DB Transaction.
- Race Condition: 2 user tạo cùng lúc → Thread sau bị BLOCK chờ Thread trước Commit → Không bao giờ trùng mã.

### FR-TXN-05: Centralized Status Management
- Mọi thay đổi trạng thái của chứng từ đều qua bảng Transaction.
- Hàm `updateStatus(transactionId, newStatus)` lock dòng Transaction rồi cập nhật `StatusID/Code/Name`.
- Bảng chứng từ gốc (Request, Payment, Advance) KHÔNG CÒN cột Status/Workflow.

### FR-TXN-06: TransactionLink (DAG — Đồ thị dòng tiền)
- Bảng Edge nối 2 Node. Denormalize cả 2 đầu: `SourceID`, `SourceReferenceID`, `SourceTypeID`, `SourceTransactionSEQ` + tương tự cho Destination.
- Hỗ trợ Gom (N Request → 1 Payment) và Tách (1 Request → N Payment).
- API truy vết: `GET /api/v1/transactions/:id/related` → Trả về Graph (Danh sách Node + Edge liên quan).

### FR-TXN-07: Unified Search Engine
- Bảng Transaction có `Title` và `SearchVector` (Full-Text Index).
- API `GET /api/v1/search?q=keyword&limit=10` tìm kiếm toàn cục, không cần UNION 6 bảng.
- Frontend: GlobalSearchBar trên Header, Debounce 300ms, Dropdown gợi ý: `[Mã số] - [Trích yếu] - [Loại] - [Trạng thái]`.
- Khi user sửa Title/Reason trên chứng từ gốc → Backend PHẢI đồng bộ `Transaction.Title`.

### FR-TXN-08: Index Strategy (3 Composite Index + Full-Text)
- Index 1: `IX_Link_Source(SourceReferenceID, DestinationTypeID)` INCLUDE → Truy xuôi.
- Index 2: `IX_Link_Dest(DestinationReferenceID, SourceTypeID)` INCLUDE → Truy ngược.
- Index 3: `IX_Link_Pair(SourceID, DestinationID)` → Graph traversal.
- Index 4: Full-Text trên `Transaction(Title, TransactionSEQ)`.

---

## 3. YÊU CẦU PHI CHỨC NĂNG
- **NFR-TXN-01:** SEQ Generation phải an toàn với > 50 request đồng thời (Pessimistic Lock).
- **NFR-TXN-02:** Unified Search response < 300ms cho 1 triệu bản ghi.
- **NFR-TXN-03:** Tạo Node PHẢI là Atomic (Node + Document + Link trong 1 DB Transaction). Fail ở bước nào → Rollback tất cả, KHÔNG tạo Orphan Node.
- **NFR-TXN-04:** Table Partitioning cho bảng Transaction khi > 5 triệu dòng.
