- Dùng bảng trung tâm `BudgetApprovalTree` chỉ với 2 cột `BudgetID` và `ApprovalTreeID` để map Ngân sách với Cây duyệt.

### 1.9. TỔNG KẾT CHUẨN HOÁ LUỒNG UI VÀ QUYỀN TRUY CẬP (FINAL)

Dựa trên yêu cầu chốt hạ cuối cùng của Stakeholder, luồng UI và logic phân quyền đã đạt đến trạng thái tối giản và hoàn hảo nhất. Chúng ta KHÔNG CẦN lưu `ExecutingDepartmentID` trong `BudgetApprovalTree` hay `DepartmentID` trong `ApprovalTree`. Mọi thứ dựa trên sự giao thoa (intersection) của Ngân sách.

**A. Hai trường hợp hiển thị Cây phê duyệt (Tùy chọn Cấu hình):**

1. **Trường hợp 1 (All - Setup Mặc định hiện tại):**
   - User thấy **TOÀN BỘ** cây phê duyệt đang Active trên hệ thống.
   - Trách nhiệm chọn đúng luồng và kiểm soát thuộc về Người duyệt (Approver).

2. **Trường hợp 2 (Theo bộ phận sử dụng - Optional Tương lai):**
   - User chỉ nhìn thấy danh sách Cây phê duyệt có liên kết với những Ngân sách mà phòng ban của User được phép xài.
   - *Logic API (Truy vấn tự động không cần Admin cấu hình thêm):* Tìm các `BudgetID` của User trong `BudgetDepartment` -> Tìm ra các `ApprovalTreeID` tương ứng trong `BudgetApprovalTree` để hiển thị.

**B. Luồng Thao tác UI của User (Không có field chọn Bộ phận):**

```
[Bước 1] User bấm Tạo Tờ trình. (Trên UI hoàn toàn không có field chọn Bộ phận).
   ↓
[Bước 2] Chọn "Cây phê duyệt" (ApprovalTree).
   - API trả về danh sách Cây duyệt theo [Trường hợp 1] (Mặc định: Thấy ALL toàn hệ thống).
   ↓
[Bước 3] Chọn "Ngân sách" (Budget).
   - API trả về danh sách TẤT CẢ các Ngân sách được kết nối với Cây phê duyệt vừa chọn ở Bước 2.
   - **Đặc biệt lưu ý (Triết lý thả cửa tuyệt đối):** KHÔNG QUAN TÂM phòng ban của User có được quyền dùng ngân sách đó hay không (Bỏ qua bảng `BudgetDepartment`). Hệ thống cứ show hết! Nếu User chọn bậy ngân sách không thuộc phòng mình, Người duyệt (Approver) sẽ chịu trách nhiệm Reject.
   ↓
[Bước 4] Điền chi tiết và Submit.
```

**KẾT LUẬN:**
Bài toán đã được bẻ khóa thành công rực rỡ. Database tinh gọn tối đa (Bảng `BudgetApprovalTree` chỉ còn 2 cột `BudgetID` và `ApprovalTreeID`). Quyền lực và trách nhiệm được phân bổ chính xác về đúng quy trình phê duyệt của con người.

---
*Bức tranh toàn cảnh đã đóng băng 100%. Chờ lệnh `[PLAN]` để tiến hành đập đi xây lại Source Code.*
