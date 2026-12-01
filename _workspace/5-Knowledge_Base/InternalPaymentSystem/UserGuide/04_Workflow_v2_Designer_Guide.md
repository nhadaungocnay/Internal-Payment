# Hướng dẫn Thiết kế Quy trình Duyệt (Workflow v2 — 5 Rổ tiền)

## 1. Nguyên tắc mới (Không cần gắn Script ngân sách thủ công)
- Toàn bộ bút toán ngân sách (Hold, Commit, Release, Adjust, Transfer, Clearing) đã **tự động chạy theo 5 Rổ tiền**.
- Các script ngân sách thủ công đã được ẩn khỏi giao diện để tránh cấu hình nhầm.

## 2. Các bước cấu hình 1 Workflow mới (`/workflow/[id]/designer`)
1. **Tab `Diagram`:** Thêm các trạng thái (`Add status`) và vẽ mũi tên chuyển bước (`Add transition`).
2. **Tab `SemanticStage`:** Kéo-thả từng thẻ trạng thái vào đúng **5 Rổ tiền**:
   - `1. Available`: Nháp, Trả về sửa (`Rework`), hoặc Từ chối / Hủy *(bật cờ `Trạng thái kết thúc`)*
   - `2. Reserved`: Chờ duyệt Tờ trình (`Request`)
   - `3. Payable`: Các bước chờ duyệt (`Trưởng phòng`, `Kế toán`, `CFO`...) — đi qua nhiều bước trong cùng rổ sẽ **không bị trừ tiền đúp**
   - `4. Advanced`: Đã giải ngân Tạm ứng (`Advance`)
   - `5. Committed`: Đã duyệt hoàn tất / Đã chi thanh toán
3. **Chọn người duyệt & rẽ nhánh:** Trên từng mũi tên, chỉ cần gắn quy tắc duyệt (`APPROVAL`) hoặc điều kiện rẽ nhánh (ví dụ vượt ngân sách → chuyển CFO).
4. **Kiểm tra quy trình:** Bấm `Kiểm tra quy trình` để đảm bảo luồng có đủ `Nháp`, `Đã duyệt`, và nhánh `Từ chối / Hủy` trước khi bấm `Save Workflow`.
