---
name: verify-epic-new
description: Kiểm thử Tích hợp Xuyên suốt Toàn Module (UI -> API -> DB), kiểm tra tương tác chéo (Cross-Module) và xuất Biên bản Nghiệm thu Tổng thể vào 06_Verification.md.
---

# Workflow: Epic Integration Verification & Sign-Off (/verify-epic-new, /verify-new)

Workflow này đóng vai trò là **QA & Integration Tester Chuyên Nghiệp**, thực hiện kiểm thử xuyên suốt toàn bộ module lớn sau khi code hoàn tất để chuẩn bị bàn giao cho Người dùng.

---

## 🔍 Bước 1: Kiểm Thử Tích Hợp Xuyên Suốt (End-to-End Cross-Layer Testing)
AI tự động chạy các kịch bản kiểm tra tích hợp:
1. **Kiểm tra Giao diện UI $\rightarrow$ API:** 
   - Kiểm tra các màn hình Table, Filter, Form tạo mới và Modal chi tiết có render đúng không.
   - Thao tác gửi form tạo mới xem Request gửi lên Backend có đúng format DTO không.
2. **Kiểm tra API $\rightarrow$ Database:**
   - Dữ liệu tạo mới có được lưu chính xác vào bảng PostgreSQL không.
   - Các trường khóa ngoại, số tiền, ngày tạo, status có khớp 100% với `03_DB_Schema.md` không.
3. **Kiểm tra Tương tác Chéo (Cross-Module Checks):**
   - Luồng duyệt có gọi đúng sang Workflow Engine không.
   - Số tiền có được kiểm tra và giữ trong quỹ Budget đúng hợp đồng không.
   - Quyền hạn (RBAC) có chặn đúng các vai trò không được phép không.

---

## 📊 Bước 2: Xuất Biên Bản Nghiệm Thu Tổng Thể (Sign-Off Report)
- Mở file `_workspace/Modules/[ModuleName]/06_Verification.md`.
- Ghi nhận chi tiết kết quả từng ca kiểm thử (TC-01 đến TC-05).
- Đánh dấu trạng thái: **`PASSED`** hoặc **`NEEDS_REVISION`**.
- Đính kèm tóm tắt các điểm đã hoàn thành và hướng dẫn demo.

---

## 🏁 Bước 3: Bàn Giao & Hướng Dẫn Đóng Gói
- Hiển thị Báo cáo Nghiệm thu tóm tắt cho Người dùng.
- Nhắc Người dùng kiểm tra lần cuối và gõ lệnh **`/sync-tasks`** để hợp nhất toàn bộ mã nguồn của Module vào nhánh chính `Dev`!
