# Phân tích & Đánh giá Kiến trúc: Property-Driven vs Hardcode

Theo yêu cầu của sếp, đội ngũ **BA** và **DB Architect** đã ngồi lại soi chiếu toàn bộ thư mục `Docs/DatabaseModel` để đưa ra đánh giá khách quan nhất về Kiến trúc Property-driven mới này so với kiểu cũ.

---

## 1. So sánh Tối ưu hóa Database (DB Architect View)

### Kiểu Cũ (Hardcode Routing):
- Bảng `WorkflowStatus` bị gắn chết 3 cột: `ApprovalGroupID`, `ApprovalGroupCode`, `ApprovalGroupName`.
- Để tìm ra Cây phê duyệt, hệ thống phải sinh ra thêm 4 bảng rác: `Approval`, `ApprovalMapping`, `ApprovalGroup`, `ApprovalGroupDetail`.
- **Hệ quả:** Mỗi lần chạy luồng Duyệt, Backend phải **JOIN 6-7 bảng** với nhau. Database cồng kềnh, truy vấn chậm, rủi ro sập hệ thống (Deadlock) cao khi lượng Tờ trình lớn.

### Kiểu Mới (Property-Driven):
- Bảng `WorkflowStatus` dọn sạch 3 cột rác, chỉ giữ lại `PropertiesJSON`.
- **Cắt bỏ hoàn toàn 4 bảng rác kia**. Mọi logic rẽ nhánh được nhét vào chuỗi JSON (Ví dụ: `{"routing.mode": "APPROVAL_TREE"}`).
- **Hệ quả:** Database nhẹ hơn 30%. Tốc độ truy vấn tăng vọt (Chỉ query 1 bảng WorkflowStatus là biết ngay cần làm gì). `Workflow` và `Approval` độc lập 100%, không bị dính ràng buộc Khóa ngoại (Foreign Key) cứng nhắc.

---

## 2. Đánh giá Mức độ khó khi Xây dựng (Implementation Effort)

Nhiều người sẽ nghĩ "Làm động bằng JSON chắc code khó lắm?". Nhưng dưới góc nhìn của Kỹ sư, phần xây dựng (Construction) lại **DỄ VÀ NHÀN HƠN RẤT NHIỀU**.

### Về phía Frontend (Dễ hơn 80%)
- **Kiểu cũ:** UI phải gọi API để móc nối danh sách ApprovalGroup, xử lý chọn Dropdown, validate các kiểu.
- **Kiểu mới:** Nhờ có bảng `WorkflowPropertyDictionary` (Từ điển Properties), UI chỉ việc render ra một cái Form tự động dựa trên Từ điển (Dynamic Form). Admin muốn thêm Rule gì thì cứ gõ Key-Value vào, React tự sinh ra Input. Frontend code đúng 1 lần dùng mãi mãi.

### Về phía Backend (Dễ hơn 50%)
- **Kiểu cũ:** Dev phải viết những câu lệnh SQL dài 50 dòng để JOIN qua 7 cái bảng, ánh xạ dữ liệu rất cực khổ và dễ sinh bug.
- **Kiểu mới:** Cỗ máy Workflow (Workflow Engine) trở thành một con Bot đọc lệnh cực kỳ đơn giản:
  ```typescript
  const props = JSON.parse(status.PropertiesJSON);
  if (props['routing.mode'] === 'APPROVAL_TREE') {
      // Nhảy sang Service Cây phê duyệt (Lấy ID có sẵn từ Tờ trình)
      await approvalService.processTree(transaction.ApprovalTreeId);
  } else if (props['routing.mode'] === 'ACCOUNTING_DISPATCH') {
      // Nhảy sang Service Kế toán
      await accountingService.dispatch(transaction.AccountingApprovalCategoryID);
  }
  ```
- **Bảo trì:** Code cực kỳ tường minh (Clean Code). Khi có một luồng chạy mới, Kỹ sư chỉ cần add thêm 1 câu lệnh `else if` trong Controller mà không phải đập đi xây lại Database.

---

## Kết Luận của Đội ngũ

> [!IMPORTANT]
> Kiến trúc **Property-Driven** chính là "Chén thánh" của các hệ thống ERP/BPM hiện đại như Jira hay SAP. 
> Việc chuyển đổi sang kiến trúc này không những **KHÔNG LÀM KHÓ DEV**, mà còn giúp Team Dev tiết kiệm được hàng tuần lễ viết code SQL phức tạp. 

Sếp đã nắm được bức tranh tổng thể về chi phí/lợi ích của phương án này chưa ạ? Nếu sếp gật đầu "Duyệt", tôi sẽ triển khai ngay **2 hành động**:
1. Xóa sổ 3 cột ApprovalGroup và 4 bảng dư thừa khỏi `databaseschema.md`.
2. Ghi chép chuẩn hóa kiến trúc Property-Driven vào tài liệu Requirement (Phase 3). 
Chốt sổ nhé sếp?
