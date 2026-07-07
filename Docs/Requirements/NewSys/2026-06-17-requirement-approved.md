# DANH SÁCH YÊU CẦU ĐÃ CHỐT (APPROVED REQUIREMENTS)
*Ngày: 2026-06-17*

## 1. QUY TẮC KHÓA CHỈNH SỬA PHIẾU (EDIT LOCK RULE)
**Nghiệp vụ áp dụng:** Các loại phiếu giao dịch (Request, Advance, Payment).
**Mô tả:** 
- Enduser chỉ có quyền Tạo và Edit (Chỉnh sửa) thông tin phiếu khi nó đang nằm ở trạng thái khởi tạo (Ví dụ: `Open`, `Draft`).
- Ngay sau khi User bấm Submit để phiếu nhảy sang trạng thái tiếp theo (Ví dụ: `Check Budget` hoặc `Awaiting Approval`), quyền Edit sẽ bị khóa hoàn toàn. User chỉ có quyền xem (Read-only) để đảm bảo không làm sai lệch số liệu khi sếp đang duyệt.

## 2. GIẢI PHÁP KỸ THUẬT ĐÃ CHỐT (TECHNICAL SOLUTION)
Áp dụng tư duy cấu trúc của Jira Workflow để giải quyết bài toán phân quyền Edit mà KHÔNG CẦN hardcode.

1. **Database:** Bổ sung thêm một cột `Properties` (kiểu JSON) vào bảng `WorkflowStatus`.
2. **Cấu hình:** 
   - Với trạng thái `Open`, Admin cấu hình Properties: `{"editable": true}`.
   - Với trạng thái `Awaiting Approval`, cấu hình: `{"editable": false}`.
3. **Backend Enforcement:** API Update (VD: `PUT /api/payments/:id`) sẽ truy vấn trạng thái hiện tại của phiếu. Bóc tách cục JSON `Properties`, nếu `editable === false` thì ném lỗi `403 Forbidden`.
4. **Frontend Enforcement:** Giao diện React Component kiểm tra cờ `editable`. Nếu `false`, tự động render tất cả Input Field sang dạng `disabled={true}` và ẩn nút Lưu/Submit.

*(Các cấu hình Condition, Validator và Post-function xử lý các logic chuyển trạng thái vẫn giữ nguyên tích hợp qua bảng `WorkflowScriptRegistry` như đã thống nhất trước đó).*

## 3. CƠ CHẾ GIAO DIỆN KẾT HỢP (TRANSITION SCREENS)
**Giải quyết bài toán:** "Tùy công việc (trạng thái) sẽ hiển thị những trường dữ liệu khác nhau".
**Giải pháp:** 
- **Giai đoạn 1 (Open):** Dùng cờ `{"editable": true}` trên Status để cho phép Enduser lập phiếu và sửa toàn bộ Form chính.
- **Giai đoạn 2 (Sau khi Submit):** Khóa cứng Form chính (`editable: false`). Nếu Kế toán hoặc Giám đốc cần bổ sung dữ liệu riêng biệt (VD: Thuế VAT, Ghi chú duyệt), họ bắt buộc phải thông qua các nút bấm chuyển trạng thái (Transition). Lúc này hệ thống sẽ bật lên các **Transition Screens (Màn hình chuyển tiếp)**. Các màn hình phụ này được code riêng để chỉ hiển thị đúng các trường dữ liệu cần thiết cho bước đó, không chạm vào dữ liệu gốc của Enduser.

## 4. QUẢN LÝ PROPERTIES BẰNG TỪ ĐIỂN (PROPERTY DICTIONARY)
**Mục tiêu:** Tối ưu trải nghiệm cấu hình (UX) cho System Admin, chống rủi ro gõ sai chính tả (Typo) làm hỏng JSON.
**Giải pháp:** 
- Xây dựng bảng **Từ điển Thuộc tính (`SystemPropertyDictionary`)**. Admin tự do định nghĩa tên các cờ (VD: `editable`, `require_attachment`) tại đây.
- Trên màn hình Giao diện cấu hình của `WorkflowStatus`, hệ thống sẽ load toàn bộ danh sách từ Từ điển lên thành các **Checkbox/Dropdown list**. Admin chỉ việc tick chọn các cờ muốn áp dụng từ danh sách có sẵn (Không phải tự gõ JSON). 
- Backend sau khi nhận lệnh sẽ tự động gom các ô đã tick, nén thành chuỗi JSON và lưu xuống cột `Properties` của DB. Đảm bảo UI thống nhất nhưng Database vẫn được tối ưu tốc độ.

## 5. KIẾN TRÚC TRANSITION SCREENS (MÀN HÌNH CHUYỂN TIẾP)
**Mục tiêu:** Hiển thị form phụ để nhập dữ liệu bổ sung khi chuyển trạng thái (VD: Nhập lý do từ chối), nhưng vẫn đảm bảo tính ổn định tối đa của hệ thống.
**Giải pháp (Chốt Phương án Tĩnh):**
- **Tuyệt đối KHÔNG sử dụng Dynamic Views (Form động tự cấu hình).** Tránh lặp lại sai lầm của hệ thống cũ.
- **Frontend (Next.js):** Coder sẽ lập trình cứng các Modal Component tĩnh (Ví dụ: `<RejectModal />`, `<TaxModal />`). Những Form này dùng TypeScript để kiểm soát dữ liệu cực kỳ chặt chẽ.
- **Database (`WorkflowStatusTransition`):** Bổ sung cột `ScreenCode` (Mã màn hình). Admin trên giao diện chỉ có quyền cấu hình map nút bấm Transition với `ScreenCode` nào, chứ không có quyền tự kéo thả thay đổi các ô Input bên trong Screen đó.
- **Backend:** Các Validator và Post-function trong `WorkflowScriptRegistry` sẽ nhận Payload tĩnh từ các Modal này để kiểm tra và xử lý dữ liệu.

## 6. KẾT HỢP ĐIỀU KIỆN LOGIC (AND/OR) CHO MÔI TRƯỜNG RULES CỦA TRANSITION
**Mục tiêu:** Cho phép Admin cấu hình luồng dữ liệu mềm dẻo dựa trên sự kết hợp phức tạp của nhiều điều kiện và xác thực (Ví dụ: "Số tiền > 50 triệu AND Chức vụ là Trưởng phòng").
**Giải pháp đã chốt:**
- **Database (`WorkflowStatusTransition`):** Tận dụng sức mạnh của cột `PropertiesJSON` để lưu trữ tập luật dạng Cây Logic lồng nhau (Nested Logic Tree). Ví dụ:
```json
{
  "conditions": {
    "operator": "AND",
    "rules": [
      { "code": "BUDGET_AVAILABLE" },
      {
        "operator": "OR",
        "rules": [
          { "code": "IS_DEPARTMENT_HEAD" },
          { "code": "IS_DIRECTOR" }
        ]
      }
    ]
  }
}
```
Thiết kế JSON này giúp hệ thống hỗ trợ cấu trúc lồng nhau vô hạn mà **KHÔNG CẦN CHỈNH SỬA DB SCHEMA**.
- **Frontend (Giao diện cấu hình Builder):** Tích hợp component **Query Builder** (cho phép kéo thả và gom nhóm Group). Admin sẽ dùng UI để trực quan hóa biểu thức (chọn AND/OR và chèn các Rules vào trong đó) thay vì phải tự gõ JSON thô cứng.

## 7. MÔ HÌNH KẾ TOÁN DISPATCHER VÀ QUYỀN BYPASS (SUPER APPROVERS)
**Mục tiêu:** Cung cấp cơ chế "Chia bài" cho Kế toán thanh toán, đồng thời cho phép các Cấp quản lý cấp cao (VD: Project Manager, Kế toán trưởng) quyền duyệt vượt cấp mà không phải chờ đợi.
**Giải pháp đã chốt:**
- **Dispatcher bằng Properties:** Tại trạng thái chờ chia bài (VD: `Awaiting Dispatch`), Kế toán sẽ chọn danh mục duyệt. Khi trạng thái chuyển sang `Awaiting Accept`, hệ thống sẽ gắn cờ `{"routing.mode": "ACCOUNTING_DISPATCH"}` (thay vì luồng Cây Phê Duyệt). Engine sẽ tự động móc nối Kế toán Default tương ứng với Danh mục đó để đẩy việc.
- **Quyền Bypass (Duyệt vượt cấp):** Config của Module Payment sẽ chứa danh sách `Super Approvers`. Khi một User trong danh sách này truy cập vào Tờ trình, hệ thống tự động sinh ra nút **[Duyệt Nhanh - Bypass]**. Thao tác này sẽ trực tiếp đẩy phiếu sang bước tiếp theo, vượt mặt tất cả các luồng duyệt cấp dưới.
