# BRD — Workflow v2 (5-Bucket SemanticStage)

> **Phạm vi:** `workflow-v2` | **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. Mục tiêu
Loại bỏ hoàn toàn việc gắn tay 24 script ngân sách rời rạc trên từng mũi tên Workflow. Người vận hành chỉ cần kéo-thả trạng thái vào **5 Rổ tiền (`SemanticStage`)**; Backend tự động chạy đúng bút toán cho cả 9 loại giao dịch.

## 2. Ánh xạ 5 Rổ tiền
| Rổ (`SemanticStage`) | Ý nghĩa | Hành động tự động khi chuyển vào |
|---|---|---|
| `1. AVAILABLE` | Khả dụng / Nháp / Từ chối / Hủy | `IsFinal=true` → `RELEASE_BUDGET`; `IsFinal=false` (Rework) → giữ HOLD |
| `2. RESERVED` | Giữ chỗ cho `Request` | `VALIDATE_BUDGET` + `HOLD_BUDGET` + `LOCK_MASTER_TYPE4` |
| `3. PAYABLE` | Công nợ chờ duyệt / chờ chi | `HOLD_BUDGET` (cùng `PAYABLE → PAYABLE` là no-op, không trừ đúp) |
| `4. ADVANCED` | Đã xuất tạm ứng cho NV | `ADVANCE_DISBURSE` (`Payable → Advanced`) |
| `5. COMMITTED` | Thực chi / Chốt sổ | `ADVANCE_CLEARING` + `COMMIT_BUDGET` (hoặc `BUDGET_ADJUST` / `BUDGET_TRANSFER`) |

## 3. Nhận diện 9 loại giao dịch không phụ thuộc tên `TransactionType`
- `FinancialStageHookService` kiểm tra trực tiếp `TransactionNodeID` trên bảng `BudgetChange` và `BudgetTransfer` (tương thích mọi mã/tên `TransactionType` tùy chỉnh).
- Giao diện Workflow Designer cung cấp Tab **`SemanticStage`** (5 cột ngang kéo-thả) đồng bộ 100% với `NodePropertiesPanel` và ẩn toàn bộ script ngân sách thủ công khỏi `AddRuleModal` & `/workflow/scripts`.
