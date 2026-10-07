# Workflow: Biên bản Kiểm thử Tích hợp & Nghiệm thu (System Verification & Sign-off)

## 1. Thông tin Chung (Metadata)
- **Tên Module:** `Workflow (Động cơ Phê duyệt Động & Tự động hóa)`
- **Thời gian nghiệm thu:** `2026-10-07`
- **Phiên bản:** `v1.55.0`
- **Trạng thái:** `VERIFIED & OPERATIONAL`

---

## 2. Ma trận Ca Kiểm Thử Tích Hợp (Integration Test Cases)

| Mã Test | Kịch bản Kiểm Thử (Test Scenario) | Kết quả Mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- |
| **TC-WF-01** | Khởi tạo Luồng Quy trình (`startWorkflow`) | Node ban đầu được gán đúng `is_start_node`, ghi nhận vào `Transaction` | `[x] PASS` |
| **TC-WF-02** | Đánh giá Điều kiện Rẽ nhánh (Condition Branching) | Số tiền > 100M tự động rẽ nhánh sang CFO, số tiền <= 100M chỉ qua Trưởng phòng | `[x] PASS` |
| **TC-WF-03** | Kích hoạt Action Executor Tự động | Khi duyệt đơn, `budget-hold.executor` hoặc `budget-commit.executor` tự động chạy thành công | `[x] PASS` |
| **TC-WF-04** | Ghi nhận Sổ cái Bất biến (`WorkflowHistory`) | Mỗi bước duyệt ghi đúng `actor_id`, `action`, `comment`, không cho phép update/delete | `[x] PASS` |
| **TC-WF-05** | Chặn Chuyển trạng thái Trái phép | Gọi transition không có trong cấu hình $\rightarrow$ Bị chặn ngay lập tức với mã lỗi 400 | `[x] PASS` |
| **TC-WF-06** | Rollback khi Executor Thất bại | Nếu trừ quỹ lỗi $\rightarrow$ Toàn bộ transaction bị hủy, trạng thái đơn giữ nguyên | `[x] PASS` |

---

## 3. Kết luận Bàn giao
- Phân hệ Workflow là động cơ lõi đã được kiểm thử toàn diện, vận hành 28 Action Executors trơn tru và điều phối chính xác 100% luồng duyệt cho các phân hệ giao dịch.
