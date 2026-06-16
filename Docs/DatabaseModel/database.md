# Database Overview

## Schema: Budget
- **Period**: quản lý kỳ
- **BudgetPeriod**: Quản lý cấp ngân sách theo kỳ và ngân sách còn lại của kỳ
- **BudgetTransaction**: Số chi tiết giao dịch +/- của ngân sách liên quan với các giao dịch tham chiếu khác
- **Budget**: Quản lý danh sách ngân sách
- **BudgetApprovalTree**: Bảng liên kết giữa danh sách ngân sách và các cây phê duyệt được sử dụng ngân sách
- **BudgetTransfer**: 
- **BudgetChange**: 
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Request
- **RequestTemplate**: Quản lý mẫu yêu cầu mua hàng
- **RequestTemplateDetail**: Danh sách chi tiết các sản phẩm trong mẫu yêu cầu mua hàng
- **RequestDetail**: Chi tiết yêu cầu mua hàng
- **RequestDetailPurchase**: 
- **Request**: quản lý danh sách yêu cầu mua hàng
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Org
- **Department**: Quản lý danh mục bộ phận phòng ban
- **Employee**: Quản lý danh mục thông tin nhân viên như email, sdt, slack... để phục vụ cho công việc phê duyệt
- **AprrovalPosition**: Quản lý danh mục chức vụ trong cây phê duyệt.
Setup mặc định thứ tự phê duyệt ( DefaultPriority) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.
Setup mặc định thứ han mức phê duyệt  (DefaultLimit) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.
- **ApprovalTransactionHistory**: Ghi nhận lịch sử phê duyệt của các giao dịch
- **Approval**: Quản lý danh sách luồng phê duyệt
- **ApprovalMapping**: Bảng mapping cây phê duyệt với Luồng phê duyệt:
- 1 Cây phê duyệt có thể có nhiều luồng phê duyệt khác nhau cho từng quy trình giao dịch riêng
- **ApprovalTree**: Quản lý danh sách cây phê duyệt của các bộ phận.
Khi phát sinh 1 cây phê duyệt mới tự động cập nhật vào trong bảng nhóm phê duyệt chi tiết 
- **ApprovalDetail**: Bảng quản lý danh sách người phê duyệt hạn mức phê duyệt của luồng phê duyệt.

Khi lấy dữ liệu tuần tự cây phê duyệt theo Priority + Limit + Enddate
Điều kiện:
- Lọc điều kiện biến @priority truyền vào từ transaction nhỏ hơn trường priority  ( Thứ tự phê duyệt)
- Tổng số tiền của Transaction lớn hơn hạn mức phê duyệt ( Kiểm tra hạn mức phê duyệt). Mặc định hạn mức phê duyệt = 0
- Ngày kết thúc lớn hơn ngày hiện tại.

Select top 1 

ApproverID
,ApproverCode
,ApproverName

FROM ApprovalDetail
Where @priority < priority
And Amount > Limit
And (EndDate is null or EndDate > getdate())

- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Purchase
- **PurchaseDetail**: 
- **Purchase**: 
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Payment
- **PaymentDetail**: 
- **Payment**: 
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Expense
- **Expense**: Quản lý mã chi phí
- **ExpenseSubCategory**: Quản lý danh mục chi phí con
- **ExpenseCategory**: Quản lý danh mục chi phí
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Product
- **Product**: quản lý sản phẩm
- **ProductSubCategory**: Quản lý danh mục sản phẩm con
- **ProdcutCategory**: Quản lý danh mục sản phẩm
- **Unit**: Quản lý đơn vị tính
- **ProductUnit**: Bảng quản lý thông tin sản phẩm với đơn vị tính
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Transaction
- **TransactionTypeCategory**: Bảng quản lý danh mục loại giao dịch
- **TransactionType**: Bảng quản lý loại giao dịch
- **Transaction**: 
- **TransactionLink**: Bảng ghi nhận liên kết giữ các giao dịch với nhau
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Workflows
- **Status**: Quản lý danh mục trạng thái
- **Workflow**: Quản lý danh mục quy trình
- **WorkflowStatusTransition**: Bảng thiết lập liên kết các Status  trong Workflow thông qua các Transition
- **WorkflowStatus**: - Bảng thiết lập các trạng thái có trong quy trình.
- Thiết lập phê duyệt cho trạng thái nếu có.
- **WorkflowHistory**: 
- **TransitionCondition**: Điều kiện hiển thị bước chuyển trạng thái (Jira-like)
- **TransitionValidator**: Xác thực trước khi chuyển trạng thái (Jira-like)
- **TransitionFunction**: Hành động hậu kỳ sau khi chuyển trạng thái (Jira-like)
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

## Schema: Advance
- **AdvancePayment**: 
- **Advance**: 
- **WorkflowScriptRegistry**: Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)

