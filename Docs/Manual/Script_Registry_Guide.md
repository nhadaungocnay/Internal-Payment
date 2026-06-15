# HƯỚNG DẪN SỬ DỤNG SCRIPT REGISTRY & SANDBOX ENGINE

Tài liệu này cung cấp hướng dẫn chi tiết dành cho **System Admin** hoặc **Developer** trong việc viết và quản trị mã JavaScript động cho Workflow Engine thông qua tính năng Script Registry.

---

## 1. Tổng quan
**Script Registry** là nơi chứa các đoạn mã JavaScript/TypeScript nhỏ bé (snippet) nhưng mang sức mạnh kiểm soát luồng nghiệp vụ. Hệ thống Sandbox Engine (`vm` của Node.js) sẽ đọc và thực thi các đoạn mã này một cách độc lập, giúp ứng dụng không bao giờ bị sập (crash) ngay cả khi bạn viết code lỗi.

### Có 3 phân loại (Category) chính:
- **Condition (Điều kiện):** Xác định xem Transition (Đường nối/Nút bấm) có được phép hiển thị cho user hiện tại hay không. Phải trả về `True` hoặc `False`.
- **Validator (Kiểm chứng):** Kiểm tra tính hợp lệ của dữ liệu khi user vừa bấm nút. Phải trả về `True` (Cho đi tiếp) hoặc ném ra Lỗi `throw new Error(...)` (Chặn lại và báo lỗi).
- **Post-Function (Hành động ngầm):** Thực thi các logic chạy ngầm sau khi tờ trình đã chuyển trạng thái thành công (Ví dụ: Trừ tiền ví ngân sách, gửi Email, gọi API hệ thống khác).

---

## 2. Quy tắc Viết Code (Syntax Rules)

Tất cả các đoạn code trong Script Registry đều được bọc bên trong một hàm (function) ẩn và được cung cấp một biến toàn cục tên là `context`.

### Biến `context` chứa những gì?
Biến `context` là một Object dạng JSON chứa toàn bộ dữ liệu của phiên làm việc hiện tại, bao gồm:
```json
{
  "ticketId": "T001",           // Mã tờ trình hiện tại
  "amount": 50000000,           // Tổng tiền của tờ trình
  "departmentId": "D02",        // Phòng ban của người tạo tờ trình
  "currentUser": {
    "id": "EMP001",
    "role": "P02",              // Chức vụ người đang thao tác
    "departmentId": "D02"
  },
  "budget": {
    "remaining": 120000000      // Ngân sách còn lại của phòng ban
  }
}
```

### Cách trả về kết quả
Bạn **BẮT BUỘC** phải gán giá trị cuối cùng vào biến có tên là `result`.

---

## 3. Các Ví dụ Mẫu (Templates)

### Mẫu 1: Condition - Chỉ cho phép Trưởng phòng bấm nút
Mục đích: Ẩn nút "Phê duyệt" đối với nhân viên thường, chỉ hiện với người có chức vụ `P02` (Trưởng phòng).
```javascript
// Phân loại: Condition
if (context.currentUser.role === 'P02') {
    result = true; // Hiện nút
} else {
    result = false; // Ẩn nút
}
```

### Mẫu 2: Validator - Kiểm tra Vượt ngân sách
Mục đích: Chặn việc gửi tờ trình nếu số tiền lớn hơn ngân sách còn lại trong ví.
```javascript
// Phân loại: Validator
if (context.amount > context.budget.remaining) {
    // Bắn lỗi ra cho UI hiển thị đỏ lòm
    throw new Error("Số tiền vượt quá ngân sách còn lại của phòng ban (" + context.budget.remaining + " VNĐ)");
}
result = true; // Nếu không lỗi thì pass
```

### Mẫu 3: Validator - Bắt buộc nhập Lý do nếu tiền > 100 triệu
```javascript
// Phân loại: Validator
if (context.amount > 100000000 && (!context.reason || context.reason.trim() === '')) {
    throw new Error("Tờ trình trên 100 triệu BẮT BUỘC phải ghi rõ lý do!");
}
result = true;
```

### Mẫu 4: Post-Function - Tính toán công thức phức tạp
Mục đích: Sau khi duyệt xong, trả về một JSON tính toán tiền Hoa hồng (Bonus) cho sale dựa trên số tiền.
```javascript
// Phân loại: Post-Function
let bonus = 0;
if (context.amount >= 50000000) {
    bonus = context.amount * 0.05; // 5%
} else {
    bonus = context.amount * 0.02; // 2%
}

// Trả về JSON để hệ thống lưu lại vào log hoặc gọi API khác
result = {
    action: "CALCULATE_BONUS",
    baseAmount: context.amount,
    calculatedBonus: bonus
};
```

---

## 4. Gọi dữ liệu từ Module khác (Cross-Module Calls)

Vì Sandbox Engine chạy trong môi trường bảo mật, nó không cho phép bạn dùng `require` hay `fetch` bừa bãi. Để giải quyết bài toán lấy dữ liệu từ các Module khác (VD: Check công nợ Kế toán, Lấy tỷ giá), hệ thống đã "nhúng" sẵn (inject) một thư viện toàn cục tên là `SystemAPI`.

Bạn có thể tận dụng **SystemAPI** để viết các Logic cực kỳ linh hoạt:

### Mẫu 5: Validator - Chặn nếu nhân viên đang nợ công ty quá 10 triệu
```javascript
// Phân loại: Validator
// Lấy công nợ của nhân viên hiện tại bằng cách gọi sang Module Kế Toán
let debt = await SystemAPI.getEmployeeDebt(context.currentUser.id);

if (debt > 10000000) {
    throw new Error("Không thể tạo thêm Tờ trình. Bạn đang nợ công ty " + debt + " VNĐ. Vui lòng thanh toán trước!");
}
result = true;
```

### Mẫu 6: Post-Function - Gửi Email tự động sau khi duyệt
```javascript
// Phân loại: Post-Function
let emailBody = "Tờ trình " + context.ticketId + " trị giá " + context.amount + " đã được sếp duyệt.";
await SystemAPI.sendEmail("ketoan@company.com", "Thông báo phê duyệt", emailBody);
result = true;
```

### Mẫu 7: Post-Function - Đọc file Template từ Server (Tương tự Jira SIL)
Mục đích: Sandbox bị cấm dùng thư viện `fs` của Node.js để bảo mật. Nhưng bạn vẫn có thể đọc các file cấu hình hoặc file Template được lưu trong một thư mục an toàn trên Server do Backend chỉ định.
```javascript
// Phân loại: Post-Function
// Lấy nội dung file HTML template từ thư mục /erp-templates/ của server
let emailTemplate = await SystemAPI.readServerFile("approved_email_template.html");

// Thay thế biến động vào template
let finalHtml = emailTemplate.replace("{{TICKET_ID}}", context.ticketId);

await SystemAPI.sendEmail("user@company.com", "Tờ trình đã duyệt", finalHtml);
result = true;
```

### Mẫu 8: Gọi Script dùng chung từ Database (Tái sử dụng code)
Mục đích: Nếu bạn có 1 đoạn logic tính Thuế rất phức tạp và muốn 10 cái Workflow khác nhau đều dùng chung, bạn có thể tạo 1 Script dùng chung trong Database (VD mã là `CALC_TAX`) và gọi nó từ các Script khác thông qua `callRule`. Cơ chế này giống hệt lệnh `include` của Jira SIL!

```javascript
// Phân loại: Post-Function
// Truyền data sang cho Script 'CALC_TAX' đang lưu trong DB xử lý
let taxInfo = await SystemAPI.callRule('CALC_TAX', { 
    baseAmount: context.amount, 
    department: context.departmentId 
});

// Lấy kết quả trả về từ Script kia để xử lý tiếp
if (taxInfo.taxAmount > 5000000) {
    await SystemAPI.sendEmail("boss@company.com", "Thuế cao", "Báo cáo: ...");
}
result = true;
```

> [!TIP]
> **IntelliSense/Gợi ý Code:** Trình soạn thảo (Monaco Editor) trên giao diện đã được cấu hình sẵn **Tự động gợi ý code (Autocomplete)**. 
> Bạn chỉ cần gõ `context.` hoặc `SystemAPI.` là danh sách các biến và hàm khả dụng sẽ tự động xổ ra y như đang code bằng VSCode thật!

---

## 5. Công cụ Sandbox Tester

Ngay bên dưới khung nhập code (IDE) có một khu vực tên là **Sandbox Tester**. Đây là công cụ mô phỏng để bạn test code trước khi lưu vào database.

**Cách dùng:**
1. Sửa lại JSON trong ô **Giả lập Context Payload** cho phù hợp với trường hợp bạn muốn test (VD: đổi `amount` thành 200 triệu).
2. Bấm nút **Chạy Test (Evaluate)**.
3. Node.js sẽ chạy độc lập đoạn code của bạn với cái JSON kia, và in kết quả ra màn hình đen bên cạnh. 
4. Nếu kết quả xanh (Hợp lệ) thì bạn yên tâm bấm Lưu. Nếu lỗi (Warning vàng/đỏ) thì bạn phải sửa code ngay lập tức.

---
> [!WARNING]
> Mặc dù Sandbox đã khóa các hàm độc hại (như `fs`, `process`), nhưng tuyệt đối **KHÔNG** sử dụng vòng lặp vô hạn `while(true)` vì nó có thể làm chậm Engine nếu Timeout Configuration cấu hình chưa đủ tốt.
