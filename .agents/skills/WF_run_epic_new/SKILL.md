---
name: run-epic-new
description: Động cơ Tự hành Thực thi Chuỗi Task Liên tục cho Module Lớn (Batch Autonomous Runner), đọc trực tiếp tài liệu từ _workspace/Modules/[ModuleName]/ để code, tự test và tự sửa lỗi không dừng.
---

# Workflow: Autonomous Epic Execution (/run-epic-new, /run-new)

Workflow này là **Động cơ Tự hành Thực thi Chuỗi Task Liên tục (Batch Autonomous Runner)**, giúp giải phóng người dùng khỏi việc phải bấm từng lệnh lẻ tẻ.

---

## 🚀 Bước 1: Nạp Ngữ Cảnh Module (Direct Context Loading)
- Đọc tham số `[ModuleName]` từ câu lệnh hoặc tự động nhận diện từ Task đầu tiên trong hàng đợi `## OPEN`.
- Mở và nạp trực tiếp toàn bộ tài liệu từ `_workspace/Modules/[ModuleName]/`:
  - `01_Architecture.md`: Hiểu luồng dữ liệu & tương tác chéo.
  - `02_API_Spec.md`: Đảm bảo kiểu dữ liệu, endpoint & DTOs chính xác.
  - `03_DB_Schema.md`: Đảm bảo schema, bảng & khóa ngoại chính xác.
  - `04_UI_Flow.md`: Đảm bảo component tree & state store chính xác.

---

## ⚡ Bước 2: Vòng Lặp Thực Thi Tự Hành Liên Tục (Non-Stop Batch Loop)
Tự động lặp qua từng Task thuộc Epic theo đúng thứ tự phụ thuộc (`blocked_by`):

1. **Chuyển trạng thái:** Đổi task sang `IN_PROGRESS` trên `TTNB.md` và trong file `TASK-XXX.md`.
2. **Thực thi mã nguồn (Code Modification):**
   - Viết/Sửa code Database, Backend, hoặc Frontend bám sát 100% tài liệu module đã nạp.
   - Áp dụng triệt để "The Ladder" (Ponytail Standard) và Clean Code.
3. **Vòng lặp Tự sửa lỗi (Self-Healing Loop):**
   - Tự động chạy lệnh build/test (L1-L3 evaluation).
   - Nếu gặp lỗi cú pháp hoặc test fail $\rightarrow$ Tự động phân tích nguyên nhân và sửa lại cho đến khi pass (tối đa 3 vòng lặp).
4. **Đóng gói Task:**
   - Tạo git commit ngắn gọn (ví dụ: `feat([module]): implement API service per TASK-XXX`).
   - Đánh dấu hoàn thành (tick hết Acceptance Criteria), cập nhật Execution Log, chuyển task sang `REVIEW` trên `TTNB.md`.
5. **Chuyển Task tiếp theo:** Tự động lấy task tiếp theo trong chuỗi và lặp lại từ mục 1 mà **không dừng lại hỏi Người dùng**.

---

## 🎯 Bước 3: Hoàn tất Chuỗi & Tự động Kích hoạt Nghiệm thu
Khi toàn bộ các Task của Epic đã hoàn tất:
- Tự động chuyển giao sang bước **`/verify-epic-new [ModuleName]`** để kiểm thử tích hợp xuyên suốt và xuất báo cáo nghiệm thu tổng thể cho Người dùng.
