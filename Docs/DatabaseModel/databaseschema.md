# Detailed Database Schema

## Schema: Budget

### Table: Period
quản lý kỳ

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID kỳ |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| PeriodCode | int | No | Mã kỳ |
| PeriodName | nvarchar(500) | Yes | Tên kỳ |
| BeginDate | date | Yes |  |
| EndDate | date | Yes |  |

### Table: BudgetPeriod
Quản lý cấp ngân sách theo kỳ và ngân sách còn lại của kỳ

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID Kỳ ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| BudgetPeriodCode | int | No | Mã kỳ ngân sách |
| BudgetPeriodName | nvarchar(500) | Yes | Tên kỳ ngân sách ( Tên kỳ + Tên ngân sách) |
| BudgetID | uniqueidentifier | Yes | ID ngân sách |
| BudgetCode | int | Yes | Mã ngân sách |
| BudgetName | nvarchar(500) | Yes | Tên ngân sách |
| PeriodID | uniqueidentifier | Yes | ID Kỳ |
| PeriodCode | int | Yes | Mã Kỳ |
| PeriodName | nvarchar(500) | Yes | Tên Kỳ |
| BudgetAmount | decimal(18)(18,3) | Yes | Số tiền ngân sách được cấp |
| BudgetAmountRemaining | decimal(18)(18,3) | Yes | Số tiền ngân sách còn lại |
| BeginDate | date | Yes | Ngày bắt đầu theo kỳ ( lấy từ bảng dữ liệu Period) |
| EndDate | date | Yes | Ngày kết thúc theo kỳ ( lấy từ bảng dữ liệu Period) |

### Table: BudgetTransaction
Số chi tiết giao dịch +/- của ngân sách liên quan với các giao dịch tham chiếu khác

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| SEQ | int | No | Người sửa |
| Calcutlation | varchar(255) | Yes | +/- |
| Amount | decimal(18)(18,3) | Yes | Số tiền vd: 500 / - 500 |
| BudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ |
| BudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ |
| BudgetPeriodName | nvarchar(255) | Yes | Tên ngân sách theo kỳ |
| Active | bit | No | 1 Active/ 0 In Active |
| ReferenceID | uniqueidentifier | Yes | ID giao dịch tham chiếu |
| ReferenceTypeID | uniqueidentifier | Yes | ID loại giao dịch tham chiếu |
| ReferenceDescription | nvarchar(2000) | Yes | Mô tả giao dịch tham chiếu |

### Table: Budget
Quản lý danh sách ngân sách

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| BudgetCode | int | Yes | Mã ngân sách |
| BudgetName | nvarchar(500) | Yes | Tên ngân sách |

### Table: BudgetApprovalTree
Bảng liên kết giữa danh sách ngân sách và các cây phê duyệt được sử dụng ngân sách

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | No | STT |
| ApprovalTreeID | uniqueidentifier | Yes | ID bộ phận |
| ApprovalTreeCode | int | Yes | Mã bộ phận |
| ApprovalTreeName | nvarchar(500) | Yes | Tên bộ phận |
| BudgetId | uniqueidentifier | Yes | ID ngân sách |
| BudgetCode | int | Yes | Mã ngân sách |
| BudgetName | nvarchar(500) | Yes | Tên ngân sách |
| BeginDate | date | Yes | Thời gian bắt đầu |
| EndDate | date | Yes | Thời gian kết thúc |

### Table: BudgetTransfer

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| TransactionTypeID | uniqueidentifier | Yes | ID loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã loại giao dich |
| TransactionTypeName | nvarchar(500) | Yes | Tên loại giao dịch |
| SEQ | int | No | Người sửa |
| SourceAmount | decimal(18)(18,3) | Yes | Số tiền vd: 500 / - 500 |
| SourceBudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ Nguồn |
| SourceBudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ Nguồn |
| SourceBudgetPeriodName | nvarchar(255) | Yes | Tên ngân sách theo kỳ Nguồn |
| DestinationAmount | decimal(18)(18,3) | Yes | Số tiền vd: 500 / - 500 |
| DestinationBudgetPeriodID | uniqueidentifier | Yes | ID ngân sách  theo kỳ nhận |
| DestinationBudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ nhận |
| DestinationBudgetPeriodName | nvarchar(255) | Yes | Tên ngân sách theo kỳ nhận |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT Transaction |
| Description | nvarchar(2000) | Yes | Nội dung |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |

### Table: BudgetChange

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| TransactionTypeID | uniqueidentifier | Yes | ID loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã loại giao dich |
| TransactionTypeName | nvarchar(500) | Yes | Tên loại giao dịch |
| SEQ | int | No | Người sửa |
| Calcutlation | varchar(255) | Yes | +/- |
| Amount | decimal(18)(18,3) | Yes | Số tiền vd: 500 / - 500 |
| BudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ |
| BudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ |
| BudgetPeriodName | nvarchar(255) | Yes | Tên ngân sách theo kỳ |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT Transaction |
| Description | nvarchar(2000) | Yes | Nội dung |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |

## Schema: Request

### Table: RequestTemplate
Quản lý mẫu yêu cầu mua hàng

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TemplateCode | varchar(255) | Yes | Mã mẫu |
| TemplateName | nvarchar(500) | Yes | Tên mẫu |

### Table: RequestTemplateDetail
Danh sách chi tiết các sản phẩm trong mẫu yêu cầu mua hàng

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| RequestTemplateID | uniqueidentifier | Yes | Loại giao dịch |
| ProductID | uniqueidentifier | Yes | ID sản phẩm |
| ProductCode | varchar(255) | Yes | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| UnitID | uniqueidentifier | Yes | ID DVT |
| UnitCode | varchar(255) | Yes | Mã DVT |
| UnitName | nvarchar(255) | Yes | Tên DVT |
| Price | decimal(18)(18,3) | Yes | Giá |
| Quantity | decimal(18)(18,3) | Yes | Số lượng |
| Amount | decimal(18)(18,3) | Yes | Tổng tiền |
| Description | varchar(500) | Yes | Mô tả |
| ExpenseID | uniqueidentifier | Yes | ID chi phí |
| ExpenseCode | varchar(255) | Yes | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |

### Table: RequestDetail
Chi tiết yêu cầu mua hàng

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| RequestID | uniqueidentifier | Yes | Loại giao dịch |
| ProductID | uniqueidentifier | Yes | ID sản phẩm |
| ProductCode | varchar(255) | Yes | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| UnitID | uniqueidentifier | Yes | ID DVT |
| UnitCode | varchar(255) | Yes | Mã DVT |
| UnitName | nvarchar(255) | Yes | Tên DVT |
| Price | decimal(18)(18,3) | Yes | Giá |
| Quantity | decimal(18)(18,3) | Yes | Số lượng |
| Amount | decimal(18)(18,3) | Yes | Số tiền |
| Description | varchar(500) | Yes | Mô tả |
| ExpenseID | uniqueidentifier | Yes | ID chi phí |
| ExpenseCode | varchar(255) | Yes | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |
| QuantityRemaining | decimal(18)(18,3) | Yes | Số lượng còn lại |

### Table: RequestDetailPurchase

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| RequestID | uniqueidentifier | Yes | ID yêu cầu |
| RequestDetailID | uniqueidentifier | Yes | ID chi tiết yêu cầu |
| ProductID | uniqueidentifier | Yes | ID sản phẩm |
| ProductCode | varchar(255) | Yes | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| UnitID | uniqueidentifier | Yes | ID DVT |
| UnitCode | varchar(255) | Yes | Mã DVT |
| UnitName | nvarchar(255) | Yes | Tên DVT |
| Price | decimal(18)(18,3) | Yes | Giá |
| Quantity | decimal(18)(18,3) | Yes | Số lượng |
| Amount | decimal(18)(18,3) | Yes | Số tiền |
| Description | varchar(500) | Yes | Mô tả |
| ExpenseID | uniqueidentifier | Yes | ID chi phí |
| ExpenseCode | varchar(255) | Yes | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |
| PurchaseID | uniqueidentifier | Yes | ID mua hàng |

### Table: Request
quản lý danh sách yêu cầu mua hàng

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
|   | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionTypeID | uniqueidentifier | Yes | ID Loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã Loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên Loại giao dịch |
| BudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ |
| BudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ |
| BudgetPeriodName | nvarchar(500) | Yes | Tên ngân sách theo kỳ |
| RequesterID | uniqueidentifier | Yes | ID Người đề nghị |
| RequesterCode | varchar(255) | Yes | Mã người đề nghị |
| RequesterName | nvarchar(500) | Yes | Tên người đề nghị |
| ApprovalTreeId | uniqueidentifier | Yes | ID cây phê duyệt |
| ApprovalTreeCode | int | Yes | Mã cây phê duyệt |
| ApprovalTreeName | nvarchar(500) | Yes | Tên cây phê duyệt |
| DepartmentID | uniqueidentifier | Yes | ID bộ phận |
| DepartmentCode | varchar(255) | Yes | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |
| TotalAmount | decimal(18)(18,3) | Yes | Tổng số tiền đề nghị |
| TotalAmountPaid | decimal(18)(18,3) | Yes | Tổng số tiền đã thanh toán |
| TotalAmountRemaining | decimal(18)(18,3) | Yes | Tổng số tiền chưa thanh toán |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| TemplateID | uniqueidentifier | Yes | ID mẫu |
| BuyerID | uniqueidentifier | Yes | ID Người mua hàng |
| BuyerCode | varchar(255) | Yes | Mã người mua hàng |
| BuyerName | nvarchar(500) | Yes | Tên người mua hàng |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT theo TransactionType |

## Schema: Org

### Table: Department
Quản lý danh mục bộ phận phòng ban

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID bộ phận |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| DepartmentCode | int | No | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |

### Table: Employee
Quản lý danh mục thông tin nhân viên như email, sdt, slack... để phục vụ cho công việc phê duyệt

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | Id Nhân viên |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | No | STT |
| EmployeeCode | varchar(255) | Yes | Mã nhân viên |
| EmployeeName | nvarchar(500) | Yes | Tên nhân viên |
| DepartmentID | uniqueidentifier | Yes | ID bộ phận |
| DepartmentCode | int | Yes | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |
| Email | varchar(255) | Yes | Email |
| PhoneNumber | varchar(12) | Yes | Số điện thoại |
| Active | bit | Yes | Còn làm việc |

### Table: Approval
Quản lý danh sách luồng phê duyệt

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| ApprovalCode | int | No | Mã phê duyệt |
| ApprovalName | nvarchar(500) | Yes | Tên phê duyệt |


### Table: ApprovalDelegation
Quản lý ủy quyền phê duyệt khi nhân sự đi vắng (Out of Office)

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| DelegatorID | uniqueidentifier | No | Người ủy quyền (Sếp) |
| DelegateeID | uniqueidentifier | No | Người được ủy quyền (Cấp dưới) |
| BeginDate | datetime | No | Từ ngày |
| EndDate | datetime | No | Đến ngày |
| Active | bit | No | 1: Đang hiệu lực |
| Reason | nvarchar(2000) | Yes | Lý do ủy quyền |

### Table: ApprovalTree
Quản lý danh sách cây phê duyệt của các bộ phận.
Khi phát sinh 1 cây phê duyệt mới tự động cập nhật vào trong bảng nhóm phê duyệt chi tiết 

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| ApprovalTreeCode | int | No | Mã cây phê duyệt |
| ApprovalTreeName | nvarchar(500) | Yes | Tên cây phê duyệt |
| DepartmentID | uniqueidentifier | Yes | ID bộ phận |
| DepartmentCode | int | Yes | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |
| DefaultApprovalID | uniqueidentifier | Yes | Id phê duyệt |
| DefaultApprovalCode | int | No | Mã phê duyệt |
| DefaultApprovalName | nvarchar(500) | Yes | Tên phê duyệt |

### Table: ApprovalDetail
Bảng quản lý danh sách người phê duyệt hạn mức phê duyệt của luồng phê duyệt.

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


| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| ApprovalID | uniqueidentifier | Yes | ID cây phê duyệt |
| ApprovalCode | int | Yes | Mã cây phê duyệt |
| ApprovalName | nvarchar(500) | Yes | Tên Cây phê duyệt |
| ApproverID | uniqueidentifier | Yes | ID Người phê duyệt |
| ApproverCode | varchar(255) | Yes | Mã Người phê duyệt |
| ApproverName | nvarchar(500) | Yes | Tên Người phê duyệt |
| PositionID | uniqueidentifier | Yes | Id Chức vụ |
| PositionCode | varchar(255) | Yes | Mã chức vụ |
| PositionName | nvarchar(500) | Yes | Tên chức vụ |
| Priority | int | Yes | Mức độ ưu tiên |
| Limit | decimal(18)(18,3) | Yes | Hạn mức tối đa được phê duyệt |
| EndDate | date | Yes | Ngày kết thúc |
| BeginDate | date | Yes | Ngày bắt đầu |

### Table: ApprovalPosition
Quản lý danh mục chức vụ trong cây phê duyệt.
Setup mặc định thứ tự phê duyệt ( DefaultPriority) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.
Setup mặc định thứ han mức phê duyệt  (DefaultLimit) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| PositionCode | varchar(255) | Yes | Mã chức vụ |
| PositionName | nvarchar(500) | Yes | Tên chức vụ |
| DefaultPriority | int | Yes | Mặc định mức độ ưu tiên nên set 100 đơn vị |
| SEQ | int | Yes | STT |
| DefaultLimit | decimal(18)(18,3) | Yes | Mặc định hạn mức tối đa được phê duyệt |

## Schema: Purchase

### Table: PurchaseDetail

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |

### Table: Purchase

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionTypeID | uniqueidentifier | Yes | ID Loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã Loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên Loại giao dịch |
| TotalAmount | decimal(18)(18,3) | Yes | Tổng số tiền đề nghị |
| TotalAmountPaid | decimal(18)(18,3) | Yes | Tổng số tiền đã thanh toán |
| TotalAmountRemaining | decimal(18)(18,3) | Yes | Tổng số tiền chưa thanh toán |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| BuyerID | uniqueidentifier | Yes | ID Người mua hàng |
| BuyerCode | varchar(255) | Yes | Mã người mua hàng |
| BuyerName | nvarchar(500) | Yes | Tên người mua hàng |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT theo TransactionType |

## Schema: Payment

### Table: PaymentDetail

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| PaymentID | uniqueidentifier | Yes | ID phiếu thanh toán |
| EmployeeAmount | decimal(18)(18,3) | Yes | Số tiền người đề nghị thanh toán ghi |
| AccountantAmount | decimal(18)(18,3) | Yes | Số tiền kế toán ghi |
| Description | varchar(500) | Yes | Mô tả |
| ExpenseID | uniqueidentifier | Yes | ID chi phí |
| ExpenseCode | varchar(255) | Yes | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |
| Amount | decimal(18)(18,3) | Yes | Số tiền thanh toán |

### Table: Payment

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionTypeID | uniqueidentifier | Yes | ID Loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã Loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên Loại giao dịch |
| BudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ |
| BudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ |
| BudgetPeriodName | nvarchar(500) | Yes | Tên ngân sách theo kỳ |
| RequesterID | uniqueidentifier | Yes | ID Người đề nghị |
| RequesterCode | varchar(255) | Yes | Mã người đề nghị |
| RequesterName | nvarchar(500) | Yes | Tên người đề nghị |
| ApprovalTreeId | uniqueidentifier | Yes | ID cây phê duyệt |
| ApprovalTreeCode | int | Yes | Mã cây phê duyệt |
| ApprovalTreeName | nvarchar(500) | Yes | Tên cây phê duyệt |
| DepartmentID | uniqueidentifier | Yes | ID bộ phận |
| DepartmentCode | varchar(255) | Yes | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |
| TotalAmount | decimal(18)(18,3) | Yes | Tổng số tiền đề nghị |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| AccountantID | uniqueidentifier | Yes | ID Kế toán |
| AccountantCode | varchar(255) | Yes | Mã Kế toán |
| AccountantName | nvarchar(500) | Yes | Tên Kế toán |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT theo TransactionType |
| AdvanceClearingTransaction | bit | Yes | Hoàn ứng |
| TotalAdvanceAmount | decimal(18)(18,3) | Yes | Tổng số tiền tạm ứng |
| ClearingAmount | decimal(18)(18,3) | Yes | Tổng số tiền hoàn ứng |
| RemainingClearingAmount | decimal(18)(18,3) | Yes | Tổng số tiền hoàn ứng còn lại |

## Schema: Expense

### Table: Expense
Quản lý mã chi phí

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| ExpenseCode | varchar(255) | Yes | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |
| SubCategoryID | uniqueidentifier | Yes | ID danh mục chi phí con |
| SubCategoryCode | varchar(255) | Yes | Mã danh mục chi phí con |
| SubCategoryName | nvarchar(500) | Yes | Tên danh mục chi phí con |

### Table: ExpenseSubCategory
Quản lý danh mục chi phí con

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| SubCategoryCode | varchar(255) | Yes | Mã danh mục chi phí con |
| SubCategoryName | nvarchar(500) | Yes | Mã danh mục chi phí con |
| CategoryID | uniqueidentifier | Yes | Id danh mục chi phí |
| CategoryCode | varchar(255) | Yes | Mã danh mục chi phí |
| CategoryName | nvarchar(500) | Yes | Tên danh mục chi phí |

### Table: ExpenseCategory
Quản lý danh mục chi phí

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| CategoryCode | varchar | Yes | Mã danh mục chi phí |
| CategoryName | nvarchar(500) | Yes | Tên danh mục chi phí |

## Schema: Product

### Table: Product
quản lý sản phẩm

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| ProductCode | varchar(255) | Yes | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| DefaultExpenseID | uniqueidentifier | Yes | ID chi phí mặc định |
| DefaultExpenseCode | varchar(255) | Yes | Mã chi phí mặc định |
| DefaultExpenseName | nvarchar(500) | Yes | Tên chi phí mặc định |
| SubCategoryID | uniqueidentifier | Yes | ID Danh mục sản phẩm con |
| SubCategoryCode | varchar(255) | Yes | Mã  danh mục sản phẩm con |
| SubCategoryName | nvarchar(500) | Yes | Tên danh mục sản phẩm con |
| DefaultUnitID | uniqueidentifier | Yes | ID đơn vị tính mặc định |
| DefaultUnitCode | varchar(255) | Yes | Mã đơn vị tính mặc định |
| DefaultUnitName | nvarchar(500) | Yes | Tên đơn vị tính mặc định |

### Table: ProductSubCategory
Quản lý danh mục sản phẩm con

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| SubCategoryCode | varchar(255) | Yes | Mã danh mục sản phẩm con |
| SubCategoryName | nvarchar(500) | Yes | Tên danh mục sản phẩm con |
| CategoryID | uniqueidentifier | Yes | ID Danh mục sản phẩm |
| CategoryCode | varchar(255) | Yes | Mã  danh mục sản phẩm |
| CategoryName | nvarchar(500) | Yes | Tên danh mục sản phẩm |

### Table: Unit
Quản lý đơn vị tính

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| UnitCode | varchar(255) | Yes | Mã đơn vị tính |
| UnitName | nvarchar(500) | Yes | Tên đơn vị tính |

### Table: ProductUnit
Bảng quản lý thông tin sản phẩm với đơn vị tính

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| ProductID | uniqueidentifier | Yes | ID sản phẩm |
| ProductCode | varchar(255) | Yes | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| UnitID | uniqueidentifier | Yes | ID đơn vị tính |
| UnitCode | varchar(255) | Yes | Mã đơn vị tính |
| UnitName | nvarchar(500) | Yes | Tên đơn vị tính |
| BeginDate | date | Yes |  |
| EndDate | date | Yes |  |

### Table: ProductCategory
Quản lý danh mục sản phẩm

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| CategoryCode | varchar(255) | Yes | Mã danh mục sản phẩm |
| CategoryName | nvarchar(500) | Yes | Tên danh mục sản phẩm |

## Schema: Transaction

### Table: TransactionTypeCategory
Bảng quản lý danh mục loại giao dịch

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| CategoryCode | varchar(255) | Yes | Mã sản phẩm |
| CategoryName | nvarchar(500) | Yes | Tên sản phẩm |

### Table: TransactionType
Bảng quản lý loại giao dịch

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionTypeCode | varchar(255) | Yes | Mã loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên loại giao dịch |
| CategoryID | uniqueidentifier | Yes | ID danh mục loại giao dịch |
| CategoryCode | varchar(255) | Yes | Mã danh mục loại giao dịch |
| CategoryName | nvarchar(500) | Yes | Tên danh mục loại giao dịch |
| CurrentSEQ | int | Yes | STT hiện tại của Transaction |
| IncrementSEQ | int | Yes | Số gia tăng của Transaction |
| WorkflowID | uniqueidentifier | Yes | Id quy trình |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |

### Table: Transaction

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionSEQ | varchar(255) | Yes | STT giao dịch |
| ReferenceID | uniqueidentifier | Yes | ID giao dịch liên quan vd: ID request,payment, budgetchange,.... |
| TransactionTypeID | uniqueidentifier | Yes | ID loại giao dịch |

### Table: TransactionLink
Bảng ghi nhận liên kết giữ các giao dịch với nhau

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| SourceID | uniqueidentifier | Yes | ID giao dịch nguồn  |
| SourceTypeID | uniqueidentifier | Yes | ID loại giao dịch nguồn |
| SourceReferenceID | uniqueidentifier | Yes | ID giao dịch liên quan vd: ID request,payment, budgetchange,.... |
| SourceTransactionSEQ | varchar(255) | Yes | STT giao dịch |
| DestinationID | uniqueidentifier | Yes | ID giao dịch đích |
| DestinationTypeID | uniqueidentifier | Yes | ID loại giao dịch đích |
| DestinationReferenceID | uniqueidentifier | Yes | ID giao dịch liên quan vd: ID request,payment, budgetchange,.... |
| DestinationTransactionSEQ | varchar(255) | Yes | STT giao dịch |

## Schema: Workflows

### Table: Status
Quản lý danh mục trạng thái

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |

### Table: Workflow
Quản lý danh mục quy trình

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |

### Table: WorkflowStatusTransition
Bảng thiết lập liên kết các Status trong Workflow (Đóng vai trò là các Nút bấm / Hành động chuyển trạng thái). Lưu trữ độc lập các Conditions, Validators, Post-functions cho từng đường nối.

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| WorkflowID | uniqueidentifier | Yes | Id quy trình |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| CurrentWorkflowStatusID | uniqueidentifier | Yes | ID trạng thái hiện tại |
| CurrentWorkflowStatusCode | varchar(255) | Yes | Mã trạng thái hiện tại |
| CurrentWorkflowStatusName | nvarchar(500) | Yes | Tên trạng thái hiện tại |
| TransitionCode | varchar(255) | No | Mã Nút bấm (VD: APPROVE, REJECT, CANCEL) |
| TransitionName | nvarchar(500) | No | Tên Nút bấm hiển thị trên UI (VD: Duyệt Tờ Trình) |
| NextWorkflowStatusID | uniqueidentifier | Yes | ID trạng thái đến (Nếu null là kết thúc Workflow) |
| NextWorkflowStatusCode | varchar(255) | Yes | Mã trạng thái đến |
| NextWorkflowStatusName | nvarchar(500) | Yes | Tên trạng thái đến |
| PropertiesJSON | nvarchar(max) | Yes | JSON lưu Conditions, Validators, Post-functions và các cấu hình UI (VD: Đổi màu nút, đổi text ngôn ngữ) |

### Table: WorkflowStatus
- Bảng thiết lập các trạng thái có trong quy trình.
- Thiết lập phê duyệt cho trạng thái nếu có.

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| WorkflowID | uniqueidentifier | Yes | Id quy trình |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| StatusID | uniqueidentifier | Yes | ID trạng thái hiện tại |
| StatusCode | varchar(255) | Yes | Mã trạng thái hiện tại |
| StatusName | nvarchar(500) | Yes | Tên trạn thái hiện tại |
| PropertiesJSON | nvarchar(max) | Yes | JSON lưu các thuộc tính mở rộng (UI, Permissions) |


### Table: WorkflowPropertyDictionary
Từ điển định nghĩa các Properties dùng chung cho toàn hệ thống Workflow

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| PropertyKey | varchar(255) | No | Khóa (VD: jira.issue.editable) |
| PropertyName | nvarchar(500) | Yes | Tên hiển thị |
| DataType | varchar(50) | Yes | string/number/boolean/json |
| Description | nvarchar(2000) | Yes | Mô tả ý nghĩa |

### Table: WorkflowScriptRegistry
Quản lý các đoạn mã Script (Post-functions, Validators) dạng String để chạy động

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| ScriptCode | varchar(255) | No | Mã Script (VD: SCRIPT_RESERVE_BUDGET) |
| ScriptName | nvarchar(500) | Yes | Tên Script |
| ScriptType | varchar(50) | Yes | CONDITION / VALIDATOR / POST_FUNCTION |
| ScriptContent | nvarchar(max) | Yes | Nội dung mã JS/TS |
| Description | nvarchar(2000) | Yes | Mô tả |

### Table: WorkflowHistory

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID  |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| TransactionID | uniqueidentifier | Yes | ID giao dịch |
| TransactionSEQ | varchar(255) | Yes | STT giao dịch |
| SEQ | int | Yes | STT |
| WorkflowID | uniqueidentifier | Yes | Id quy trình |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| CurrentWorkflowStatusID | uniqueidentifier | Yes | ID trạng thái hiện tại |
| CurrentWorkflowStatusCode | varchar(255) | Yes | Mã trạng thái hiện tại |
| CurrentWorkflowStatusName | nvarchar(500) | Yes | Tên trạn thái hiện tại |
| TransitionID | uniqueidentifier | Yes | ID chuyển tiếp |
| TransitionCode | varchar(255) | Yes | Mã chuyển tiếp |
| TransitionName | nvarchar(500) | Yes | Tên chuyển tiếp |
| NextWorkflowStatusID | uniqueidentifier | Yes | ID trạng thái đến |
| NextWorkflowStatusCode | varchar(255) | Yes | Mã trạng thái đến |
| NextWorkflowStatusName | nvarchar(500) | Yes | Tên trạng thái đến |
| TransactionTypeID | uniqueidentifier | Yes | ID Loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã Loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên Loại giao dịch |

## Schema: Advance

### Table: AdvancePayment

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| AdvanceID | uniqueidentifier | Yes | ID tạm ứng |
| CurrentRemainingAmount | decimal(18)(18,3) | Yes | Số tiền tạm ứng còn lại hiện tại |
| NewRemainingAmount | decimal(18)(18,3) | Yes | Số tiền tạm ứng còn lại sau khi đối trừ hoàn ứng |
| PaymentID | uniqueidentifier | Yes | ID thanh toán |
| ClearingAmount | decimal(18)(18,3) | Yes | Số tiền hoàn ứng  |
| RemainingClearingAmount | decimal(18)(18,3) | Yes | Số tiền hoàn ứng còn lại sau khi đối trừ tạm ứng |

### Table: Advance

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID ngân sách |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| SEQ | int | Yes | STT |
| TransactionTypeID | uniqueidentifier | Yes | ID Loại giao dịch |
| TransactionTypeCode | varchar(255) | Yes | Mã Loại giao dịch |
| TransactionTypeName | nvarchar(500) | Yes | Tên Loại giao dịch |
| BudgetPeriodID | uniqueidentifier | Yes | ID ngân sách theo kỳ |
| BudgetPeriodCode | int | Yes | Mã ngân sách theo kỳ |
| BudgetPeriodName | nvarchar(500) | Yes | Tên ngân sách theo kỳ |
| RequesterID | uniqueidentifier | Yes | ID Người đề nghị |
| RequesterCode | varchar(255) | Yes | Mã người đề nghị |
| RequesterName | nvarchar(500) | Yes | Tên người đề nghị |
| ApprovalTreeId | uniqueidentifier | Yes | ID cây phê duyệt |
| ApprovalTreeCode | int | Yes | Mã cây phê duyệt |
| ApprovalTreeName | nvarchar(500) | Yes | Tên cây phê duyệt |
| DepartmentID | uniqueidentifier | Yes | ID bộ phận |
| DepartmentCode | varchar(255) | Yes | Mã bộ phận |
| DepartmentName | nvarchar(500) | Yes | Tên bộ phận |
| AdvanceAmount | decimal(18)(18,3) | Yes | Tổng số tiền tạm ứng |
| ClearingAmount | decimal(18)(18,3) | Yes | Tổng số tiền hoàn ứng |
| RemainingAmount | decimal(18)(18,3) | Yes | Tổng số tiền tạm ứng còn lại |
| StatusID | uniqueidentifier | Yes | ID trạng thái |
| StatusCode | varchar(255) | Yes | Mã trạng thái |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| WorkflowID | uniqueidentifier | Yes | Id quy trinh |
| WorkflowCode | varchar(255) | Yes | Mã quy trinh |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |
| AccountantID | uniqueidentifier | Yes | ID Kế toán |
| AccountantCode | varchar(255) | Yes | Mã Kế toán |
| AccountantName | nvarchar(500) | Yes | Tên Kế toán |
| TransactionID | uniqueidentifier | Yes | ID Transaction |
| TransactionSEQ | varchar(255) | Yes | STT theo TransactionType |

## Schema: PaymentConfig

### Table: AccountingApprovalCategory
Quản lý danh mục Mục phê duyệt chi phí do Kế toán trưởng cấu hình, phục vụ bước Dispatcher (Chia bài).

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| CategoryCode | varchar(255) | No | Mã danh mục |
| CategoryName | nvarchar(500) | No | Tên Mục phê duyệt chi phí |
| Active | bit | No | 1: Đang hiệu lực |

### Table: AccountingCategoryApprover
Danh sách người được quyền duyệt cho từng Mục chi phí. Thay vì 1 người, ta lưu danh sách (1-N). Kế toán trưởng chỉ cần add tên mình vào tất cả danh mục là auto có quyền Bypass.

| Column Name | Type | Nullable | Comment |
| --- | --- | --- | --- |
| PrimaryKey | uniqueidentifier | No | ID |
| CreationTimestamp | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| CategoryID | uniqueidentifier | No | ID Mục phê duyệt chi phí |
| ApproverID | uniqueidentifier | No | ID Người được quyền duyệt |
| ApproverName | nvarchar(500) | Yes | Tên Người được quyền duyệt |

