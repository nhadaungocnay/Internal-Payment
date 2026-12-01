# Hướng dẫn Tờ trình, 4 Loại Thanh toán & Bảng lương

## 1. Tờ trình mua sắm (`Request` — `/request`)
- Tạo mới tờ trình, chọn `BudgetPeriod` và nhập các dòng chi tiết dự toán.
- Khi bấm **Gửi duyệt (Submit)**: Tiền chuyển `Available → Reserved` (giữ chỗ).
- Nếu bị **Từ chối / Hủy**: Tiền tự động hoàn về `Available`.

## 2. 4 Loại Thanh toán (`Payment` — `/payment`)
| Loại | Tên | Cách sử dụng |
|---|---|---|
| **Type 1** | `REQUEST_BASED` | Thanh toán dựa trên `Request` đã duyệt (`Reserved → Payable → Committed`). |
| **Type 2** | `ADVANCE_CLEARING` | Thanh toán hoàn ứng đối trừ vào phiếu `Advance` đã chi. |
| **Type 3** | `DIRECT_EXPENSE` | Thanh toán chi phí trực tiếp không cần `Request` (`Available → Payable → Committed`). |
| **Type 4** | `MASTER_CHILD` | Thanh toán tổng (Master) chia nhiều đợt thanh toán con (`ChildPayment`). |

## 3. Bảng lương (`Payroll` — `/payroll`)
- Tạo bảng lương định kỳ, gắn `TransactionNodeID` & `BudgetPeriodID`.
- Submit → giữ tiền ở `Payable`; Duyệt xong → chốt sổ `Committed`; Trả về sửa (`Rework`) → giữ nguyên tiền đang HOLD.
