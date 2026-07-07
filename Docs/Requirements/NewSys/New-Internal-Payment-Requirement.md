# TÀI LIỆU YÊU CẦU NGHIỆP VỤ HỆ THỐNG MỚI (NEW SYSTEM PRD)
*Tác giả: Business Analyst Persona*
*Dự án: Internal Payment System*

## 1. TẦM NHÌN VÀ SỰ THAY ĐỔI KIẾN TRÚC
Dựa trên những phân tích từ các giai đoạn trước, hệ thống cũ đã gặp phải điểm nghẽn nghiêm trọng về tính ổn định do sử dụng kiến trúc "Dynamic View" (Giao diện động lưu XML trong CSDL). Việc thiếu đồng bộ giữa cấu trúc Database và cấu hình UI dẫn đến các lỗi 500 liên tục.

Vì vậy, **Hệ thống mới sẽ đoạn tuyệt với Dynamic Views ở tầng giao dịch.**
- Các màn hình cốt lõi như Request, Advance, Payment, Budget sẽ được thiết kế dạng **Static Components** (Code cứng bằng React/Next.js). Đảm bảo kiểm soát chặt chẽ từng trường dữ liệu, validation realtime và trải nghiệm UX mượt mà.
- Tuy nhiên, hệ thống **Menu (AppMenu)** vẫn giữ cơ chế quản lý động để phân quyền hiển thị linh hoạt theo Role.

## 2. QUY TRÌNH NGHIỆP VỤ CỐT LÕI (CORE TRANSACTIONS LIFECYCLE)

Vòng đời của dòng tiền trong hệ thống đi qua 4 giai đoạn chính, liên kết chặt chẽ qua 3 Module: Workflow, Budget và Transactions.

### Giai đoạn 1: Khởi tạo Yêu cầu (Request)
Nhân viên (Requester) truy cập hệ thống tạo phiếu xin cấp ngân sách mua sắm/thanh toán.
Hệ thống ép buộc người dùng phải chọn đúng `ExpenseId` (Mã phí) và `BudgetId` (Túi ngân sách).
Khi Submit, Backend sẽ kích hoạt **Transaction Database (ACID)** thực hiện đồng thời 2 việc:
1. **Budget Encumbrance:** Gọi qua module Budget để giữ chỗ (HOLD) số tiền `TotalAmount`. Nếu quỹ không đủ -> Chặn tạo phiếu.
2. **Approval Initiation:** Khởi tạo quy trình duyệt, tìm kiếm sếp cần duyệt đầu tiên thông qua thuật toán của bảng `ApprovalDetail` (Dựa trên Limit và Priority).

### Giai đoạn 2: Tạm ứng (Advance - Tùy chọn)
Nếu nhân viên cần tiền mặt đi công tác, họ tạo phiếu Advance. Luồng xử lý tương tự như Request (Cũng giữ chỗ ngân sách và chạy qua Workflow duyệt).
Điểm khác biệt là dòng tiền này bị treo dưới dạng công nợ (Uncleared Advance).

### Giai đoạn 3: Phê duyệt Lai (Hybrid Approval Engine)
Hệ thống không dùng Workflow State Machine tĩnh (Ví dụ: Trưởng phòng -> Giám đốc -> Kế toán). Vì mô hình này sẽ gãy nếu nhân viên xin 50 ngàn đồng (Không cần lên Giám đốc).
Thay vào đó, sử dụng **Hybrid Engine**:
- Dựa vào Hạn mức (Limit): Nếu phiếu 5 triệu, mà Trưởng phòng giới hạn 2 triệu -> Bắt buộc đẩy lên Giám đốc. Nếu Giám đốc giới hạn 10 triệu -> Giám đốc duyệt là xong phiếu.
- Dựa vào Node Workflow: Các Script ẩn (Post-functions chạy bằng `isolated-vm` Sandbox) sẽ kiểm tra logic nghiệp vụ mỗi khi phiếu nhảy trạng thái. Ví dụ: Gửi email, hay Cảnh báo hết quỹ.

### Giai đoạn 4: Thanh toán & Hoàn ứng (Payment & Clearance)
Bước cuối để tiền thực sự ra khỏi tài khoản công ty.
- Với thanh toán thông thường: Chuyển tiền từ trạng thái HOLD sang COMMITTED.
- **Nghiệp vụ Hoàn Ứng (Advance Clearance) - Bài toán cốt lõi:**
  Kế toán đối chiếu Hóa đơn thực tế (Amount) với Số tiền đã ứng (AdvanceAmount).
  - Nếu chi lố: Phải Hold bù phần thiếu hụt vào Ngân sách trước khi cấn trừ.
  - Nếu chi dư: Nhả lại (Refund) phần tiền Hold thừa cho phòng ban, cập nhật trạng thái thu hồi nợ của nhân viên.

## 3. TÀI LIỆU CHI TIẾT TỪNG MODULE
Toàn bộ logic sâu sát về Ràng buộc dữ liệu (Validations), Edge Cases, và API Endpoints đã được viết chi tiết trong 5 tài liệu cấu thành của thư mục `Module/`:
1. [Phase1_MasterData.md](./Module/Phase1_MasterData.md): Tổ chức phòng ban, hàng hóa, mã phí.
2. [Phase2_Budget.md](./Module/Phase2_Budget.md): Ma trận cấp quỹ, đóng băng kỳ, luật trừ tiền.
3. [Phase3_Workflow_Approval.md](./Module/Phase3_Workflow_Approval.md): Động cơ duyệt lai, thuật toán tìm người duyệt.
4. [Phase4_Request.md](./Module/Phase4_Request.md): Quản lý tờ trình, tích hợp Budget Reserve.
5. [Phase5_Advance_Payment.md](./Module/Phase5_Advance_Payment.md): Siêu thuật toán đối trừ hoàn ứng của Kế toán.

---
**Kết luận:** Bản PRD này được viết mới hoàn toàn, dọn dẹp các khái niệm dư thừa, xoáy sâu vào logic Kế toán Tài chính và khả năng ổn định của Backend. Hệ thống đã sẵn sàng để đội Tech Lead (Database Architect) đưa ra bản thiết kế kỹ thuật tương ứng.
