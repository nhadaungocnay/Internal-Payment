# BRD — Payment 4 Types, Request, Advance & Payroll

> **Phạm vi:** `payment-4-types` | **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. 4 Loại Thanh toán (`PaymentBehavior`)
| Loại | Behavior | Luồng 5-Bucket |
|---|---|---|
| **Type 1** | `REQUEST_BASED` | `Reserved → Payable → Committed` (giải trừ từ `Request` đã duyệt) |
| **Type 2** | `ADVANCE_CLEARING` | `Advanced → Available → Committed` (đảo kép hoàn ứng trước khi chốt sổ) |
| **Type 3** | `DIRECT_EXPENSE` | `Available → Payable → Committed` (chi trực tiếp; hỗ trợ `AllowAdvanceClearing`) |
| **Type 4** | `MASTER_CHILD` | Payment tổng khóa Master khi Submit (`LOCK_MASTER_TYPE4`), chia nhiều đợt con |

## 2. Tạm ứng (`Advance`), Hoàn tiền (`AdvanceRefund`) & Bảng lương (`Payroll`)
- **Advance:** `Available → Payable` (Submit) → `Payable → Advanced` (Kế toán giải ngân).
- **AdvanceRefund:** Trả tiền mặt thừa khi chi ít hơn tạm ứng (`Advanced → Available`).
- **Payroll:** Chi lương định kỳ theo `Payroll` + `PayrollDetail`, `Available → Payable → Committed` (Rework giữ HOLD).
