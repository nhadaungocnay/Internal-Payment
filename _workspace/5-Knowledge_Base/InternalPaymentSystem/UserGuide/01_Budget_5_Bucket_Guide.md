# Hướng dẫn Module Ngân sách (Budget 5-Bucket)

## 1. Ý nghĩa 5 Rổ tiền
Mỗi kỳ ngân sách (`BudgetPeriod`) quản lý tiền theo 5 rổ tách bạch:
1. **Available (Khả dụng):** Tiền còn rảnh, được phép lập đề nghị chi tiếp.
2. **Reserved (Giữ chỗ):** Tiền đã xí chỗ cho Tờ trình (`Request`), chưa chi tiền mặt.
3. **Payable (Phải trả):** Công nợ chuẩn bị chi (`Payment`, `Advance`, `Payroll` đang chờ duyệt/chờ chi).
4. **Advanced (Đã tạm ứng):** Tiền đã xuất đưa nhân viên cầm, chờ hóa đơn hoàn ứng.
5. **Committed (Thực chi):** Tiền đã chi xong và chốt sổ.

```text
Available = (Allocated + Adjustment) - (Reserved + Payable + Advanced + Committed)
```

## 2. Thao tác cơ bản
- **Tạo Quỹ & Kỳ (`/budget/list`, `/budget/period`, `/budget/allocation`):** Tạo quỹ, chọn kỳ (Tháng/Quý/Năm), nhập hạn mức `AllocatedAmount` và gán phòng ban được phép sử dụng (`BudgetDepartment`).
- **Điều chỉnh ngân sách (`BudgetChange`):** Tạo phiếu tăng/giảm `AdjustmentAmount` giữa kỳ.
- **Chuyển ngân sách (`BudgetTransfer`):** Chuyển phần `Available` còn dư từ Quỹ nguồn sang Quỹ đích.
- **Chính sách vượt ngân sách:** `BLOCK` (chặn cứng), `REQUIRE_MANAGER_APPROVAL` (chuyển CFO/Chủ quỹ duyệt), hoặc `ALLOW_ALL` (cảnh báo).
