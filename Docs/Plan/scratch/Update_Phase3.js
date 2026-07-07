const fs = require('fs');

let md = fs.readFileSync('Docs/Requirements/NewSys/Module/Phase3_Workflow_Approval.md', 'utf-8');

// Update section 2.2 to include ApprovalType and Parallel approval, and Delegation
const oldRoutingText = `**2. Cơ chế tuần tự hóa thứ tự duyệt (ApprovalDetail Limit & Priority):**
- Bảng \`ApprovalDetail\` định nghĩa các nhánh (steps) của cây. Định nghĩa ai duyệt (\`ApproverID\`/\`PositionID\`), ưu tiên duyệt trước hay sau (\`Priority\`), và hạn mức bao nhiêu (\`Limit\`).
- **Thuật toán lấy người duyệt tiếp theo:**
  - Bước 1: Khi đến một trạng thái cần duyệt, hệ thống lôi \`ApprovalTree\` tương ứng ra.
  - Bước 2: Tìm kiếm trong \`ApprovalDetail\` record có \`Limit > TotalAmount\` và \`Priority\` nhỏ nhất (ưu tiên duyệt trước), nhưng phải lớn hơn Priority của người vừa duyệt xong.
  - Bước 3: Gắn \`ApproverId\` vừa tìm được vào trường "Người duyệt hiện tại" của Tờ trình.
  - Bước 4: Nếu không còn ai thỏa mãn điều kiện -> Bước phê duyệt của Trạng thái này hoàn thành -> Workflow tự động gọi Transition để sang trạng thái tiếp theo.`;

const newRoutingText = `**2. Cơ chế Thứ tự duyệt & Duyệt song song (Priority & ApprovalType):**
- Bảng \`ApprovalDetail\` định nghĩa các nhánh (steps) của cây. Gồm ai duyệt (\`ApproverID\`/\`PositionID\`), ưu tiên duyệt trước hay sau (\`Priority\`), hạn mức (\`Limit\`), và cơ chế duyệt (\`ApprovalType\`).
- **ApprovalType (ANY vs ALL):**
  - \`ANY\`: Tại cùng một Priority, nếu có nhiều người, chỉ cần 1 người ký là luồng chạy tiếp.
  - \`ALL\`: Tại cùng một Priority, tất cả mọi người đều phải ký thì mới qua bước tiếp theo (Giải quyết triệt để bài toán **Duyệt song song - Parallel Approval**).
- **Thuật toán tìm người duyệt:**
  - Bước 1: Lôi \`ApprovalTree\` dựa vào Workflow Status.
  - Bước 2: Tìm các \`ApprovalDetail\` thỏa mãn \`Limit > TotalAmount\` ở mức \`Priority\` thấp nhất tiếp theo.
  - Bước 3: Gán danh sách Approvers này vào Tờ trình. (Nếu \`ApprovalType = ALL\`, tất cả đều nhận được thông báo duyệt).

**3. Ủy Quyền Phê Duyệt (Delegation / Out of Office):**
Đây là tính năng sinh tồn của hệ thống. Quản lý bởi bảng \`ApprovalDelegation\`.
- Khi sếp đi vắng, sếp tạo record ủy quyền cho nhân viên cấp dưới (từ ngày A đến ngày B).
- Thuật toán ở Bước 3 sẽ tự động rà soát bảng \`ApprovalDelegation\`. Nếu thấy \`ApproverID\` đang có lệnh ủy quyền hợp lệ, hệ thống tự động đổi người nhận thông báo thành \`DelegateeID\`.
- Trên Audit Log vẫn lưu vết: "Người duyệt thực tế: Nguyễn Văn B (Duyệt thay cho Trần Văn A)".`;

md = md.replace(oldRoutingText, newRoutingText);

// Update section "3. Vượt hạn mức (Limit Bypass)" to be "4. Vượt hạn mức"
md = md.replace("**3. Vượt hạn mức (Limit Bypass):**", "**4. Vượt hạn mức (Limit Bypass):**");

fs.writeFileSync('Docs/Requirements/NewSys/Module/Phase3_Workflow_Approval.md', md, 'utf-8');
console.log('Updated Phase3_Workflow_Approval.md successfully');
