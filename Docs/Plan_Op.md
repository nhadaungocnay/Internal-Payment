# Kế hoạch Tối ưu Quy trình Quản lý Thanh toán Nội bộ (Internal Payment Management)

## 1. Vấn đề của quy trình thanh toán nội bộ truyền thống
Trước khi đi vào giải pháp, chúng ta cần nhìn nhận các "điểm nghẽn" thường gặp:
- **Thiếu kiểm soát ngân sách:** Chi tiêu vượt định mức do không đối chiếu kịp thời giữa kế toán và các phòng ban.
- **Quy trình thủ công & giấy tờ:** Trình ký chứng từ giấy mất nhiều thời gian, dễ thất lạc.
- **Tạm ứng kéo dài:** Khó theo dõi, nhắc nhở và đối trừ công nợ tạm ứng của nhân viên.
- **Giao tiếp kém:** Nhân viên không biết trạng thái hồ sơ thanh toán đang ở bước nào, ai đang giữ.

---

## 2. Giải pháp Tối ưu dựa trên Hệ thống Dữ liệu Hiện có
Dựa trên kiến trúc cơ sở dữ liệu đã phân tích (`Budget_v2.ndm2`), tôi đề xuất phương án tối ưu quy trình thanh toán nội bộ bằng cách kết nối chặt chẽ 4 trụ cột: **Ngân sách (Budget) - Giao dịch (Transaction) - Phê duyệt (Approval) - Thanh toán/Tạm ứng (Payment/Advance)**.

### 2.1. Kiểm soát Ngân sách Chủ động (Pre-budget Control)
Đây là "vũ khí" mạnh nhất của hệ thống này. Thay vì chi xong mới hạch toán trừ ngân sách, chúng ta sẽ quản lý từ gốc:
- **Cơ chế "Giữ chỗ" (Fund Reservation):** Ngay khi một yêu cầu Tạm ứng (`Advance`) hoặc Đề nghị thanh toán (`Payment`) được tạo ra, hệ thống tự động đối chiếu với `BudgetPeriod` (Ngân sách trong kỳ) của phòng ban đó.
- Hệ thống sẽ tạo một `BudgetTransaction` ở trạng thái *Pending* để "giữ chỗ" khoản tiền này, đảm bảo quỹ không bị chi lạm bởi các yêu cầu khác cùng lúc.
- **Chặn vượt trần:** Nếu số tiền vượt quá ngân sách khả dụng, hệ thống không cho trình duyệt và yêu cầu thực hiện quy trình Xin cấp ngân sách bổ sung (`BudgetChange`/`BudgetTransfer`).

### 2.2. Phê duyệt Động và Đa cấp (Dynamic Limit-based Approval)
Tận dụng triệt để sức mạnh của các bảng `ApprovalTree`, `ApprovalMapping` và `ApprovalDetail`:
- **Định tuyến theo hạn mức (Smart Routing):** Hệ thống không dùng luồng cứng (hardcode) mà dựa vào số tiền thực tế của Đề nghị thanh toán để quyết định cấp duyệt.
  - *Ví dụ:* Thanh toán < 5 triệu (Chỉ cần Trưởng phòng -> Kế toán). 
  - Thanh toán từ 5 - 20 triệu (Trưởng phòng -> Kế toán trưởng). 
  - Thanh toán > 20 triệu (Trưởng phòng -> Kế toán trưởng -> Giám đốc).
- **Lưu vết pháp lý:** Mọi hành động Duyệt/Từ chối đều ghi vào `ApprovalTransactionHistory` cùng thời gian và lý do cụ thể.

### 2.3. Tự động Hóa Tạm ứng và Đối trừ Hoàn ứng (Automated Advance Clearance)
Liên kết logic giữa bảng `Advance` và bảng `Payment` thông qua `AdvancePayment`:
- **Quy trình đóng vòng:** 
  1. Nhân viên xin Tạm ứng trước cho một sự kiện/công tác.
  2. Sau sự kiện, nhân viên làm Đề nghị thanh toán (`Payment`) các hóa đơn thực tế.
  3. Hệ thống bắt buộc người dùng chọn các mã Tạm ứng đang mở để **đối trừ tự động**.
- **Xử lý chênh lệch thông minh:**
  - *Thực chi < Tạm ứng:* Yêu cầu nhân viên nộp lại tiền thừa.
  - *Thực chi > Tạm ứng:* Kế toán chi bổ sung phần chênh lệch.

### 2.4. Số hóa Chứng từ & Cổng Thông tin Nhân viên (Self-Service Portal)
- Ứng dụng mô hình "Paperless": Mọi chứng từ (Hóa đơn, biên bản nghiệm thu, báo giá) đều được scan/chụp ảnh đính kèm trên Web App.
- Nhân viên có một Dashboard riêng để theo dõi *Real-time* trạng thái phiếu của mình qua `WorkflowHistory` (Ví dụ: "Đang chờ Kế toán trưởng duyệt" hay "Đã chuyển tiền").

---

## 3. Tóm tắt Luồng Nghiệp vụ Thanh toán Tối ưu (Optimal Workflow)

1. **Khởi tạo (User):** Nhân viên lên Web App tạo Phiếu Đề nghị Thanh toán/Tạm ứng, đính kèm file chứng từ.
2. **Kiểm tra Ngân sách (System):** Hệ thống tự động kiểm tra `Budget` của phòng ban. Nếu đạt, "giữ chỗ" số tiền.
3. **Phê duyệt tự động (System + Managers):** Dựa vào Số tiền (Limit), hệ thống tìm `ApprovalDetail` và đẩy thông báo cho các cấp Quản lý/Sếp qua Email/App để phê duyệt số.
4. **Kiểm tra & Đối trừ (Accountant):** Kế toán duyệt chứng từ hợp lệ, hệ thống tự động đối trừ `Advance` nếu có.
5. **Thực chi (Cashier):** Thủ quỹ/Kế toán thực hiện chi khoản tiền. Trạng thái cập nhật thành *Đã chi/Hoàn tất*.
6. **Ghi nhận Cuối cùng (System):** Hệ thống chuyển trạng thái `BudgetTransaction` sang Thực chi, chính thức giảm Ngân sách khả dụng.

---

> [!TIP]
> **Giá trị cốt lõi mang lại:**
> - **Tiết kiệm 80% thời gian** chết so với trình ký giấy tờ.
> - **Zero Over-budgeting:** Chấm dứt hoàn toàn tình trạng chi lạm ngân sách nhờ cơ chế kiểm tra và giữ chỗ tự động từ đầu nguồn.
> - **Dữ liệu Real-time:** Cấp quản lý luôn nắm được bức tranh dòng tiền chi tiêu nội bộ tại mọi thời điểm.
