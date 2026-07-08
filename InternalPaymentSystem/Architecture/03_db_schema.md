```mermaid
erDiagram
  WorkflowStatusTransition {
    uuid id
    uuid WorkflowID
    uuid FromStatusID
    uuid ToStatusID
    varchar TransitionName
    varchar ScreenCode
    varchar PropertiesJSON
  }

  WorkflowStatus {
    uuid id
    uuid WorkflowID
    uuid StatusID
    varchar StatusCode
    varchar StatusName
    boolean IsInitial
    boolean IsFinal
    varchar PropertiesJSON
  }

  WorkflowScriptRegistry {
    uuid id
    varchar ScriptCode
    varchar ScriptName
    varchar ScriptType
    text ScriptContent
    boolean Active
    boolean IsSystem
  }

  WorkflowPropertyDictionary {
    uuid id
    varchar PropertyKey
    varchar DataType
    varchar Description
    varchar DefaultValue
  }

  WorkflowHistory {
    uuid id
    uuid TransactionID
    uuid TransitionID
    uuid FromStatusID
    uuid ToStatusID
    varchar TransitionName
    varchar FromStatusName
    varchar ToStatusName
    varchar Comment
    varchar CreatedBy
  }

  Workflow {
    uuid id
    varchar WorkflowCode
    varchar WorkflowName
  }

  StatusCategory {
    uuid id
    varchar CategoryCode
    varchar CategoryName
    varchar BackgroundColor
    varchar BorderColor
    varchar TextColor
    boolean Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Status {
    uuid id
    varchar StatusCode
    varchar StatusName
    uuid CategoryID
    boolean Active
  }

  TransactionTypeCategory {
    uuid id
    varchar CategoryCode
    varchar CategoryName
  }

  TransactionType {
    uuid id
    varchar TransactionTypeCode
    varchar TransactionTypeName
    uuid CategoryID
    int CurrentSEQ
    int IncrementSEQ
    uuid WorkflowID
    varchar WorkflowCode
    varchar WorkflowName
    varchar TargetEntity
    text PayloadSchema
  }

  TransactionLink {
    uuid id
    uuid SourceID
    uuid SourceReferenceID
    uuid SourceTypeID
    varchar SourceTransactionSEQ
    uuid DestinationID
    uuid DestinationReferenceID
    uuid DestinationTypeID
    varchar DestinationTransactionSEQ
  }

  Transaction {
    uuid id
    int SEQ
    varchar TransactionSEQ
    uuid ReferenceID
    uuid TransactionTypeID
    varchar TransactionTypeCode
    varchar TransactionTypeName
    varchar Title
    uuid StatusID
    varchar StatusCode
    varchar StatusName
    uuid WorkflowID
    varchar WorkflowCode
    varchar WorkflowName
    varchar CreatedBy
    uuid CurrentApproverID
    uuid ApprovalTreeID
    int CurrentPriority
    int ApprovalTreeVersion
    varchar ApprovalType
    varchar ApprovalResult
    uuid CostApprovalTreeID
  }

  RequestTemplateDetail {
    uuid id
    uuid TemplateID
    uuid ProductID
    uuid ExpenseID
    varchar DefaultPrice
    varchar DefaultQuantity
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  RequestTemplate {
    uuid id
    varchar TemplateCode
    varchar TemplateName
    uuid BudgetPeriodID
    uuid ApprovalTreeID
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  RequestDetail {
    uuid id
    uuid RequestID
    int SEQ
    varchar Description
    uuid ProductID
    uuid ExpenseID
    uuid UnitID
    varchar Price
    varchar Quantity
    varchar Amount
    varchar QuantityRemaining
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Request {
    uuid id
    uuid TransactionNodeID
    varchar Title
    uuid RequesterID
    uuid DepartmentID
    uuid BudgetPeriodID
    uuid ApprovalTreeID
    uuid BuyerID
    uuid TemplateID
    varchar TotalAmount
    varchar TotalAmountPaid
    varchar TotalAmountRemaining
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Unit {
    uuid id
    varchar UnitCode
    varchar UnitName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ProductUnit {
    uuid id
    varchar ProductID
    varchar UnitID
    varchar BeginDate
    varchar EndDate
    decimal ConversionRate
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ProductSubCategory {
    uuid id
    varchar CategoryID
    varchar SubCategoryCode
    varchar SubCategoryName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ProductCategory {
    uuid id
    varchar CategoryCode
    varchar CategoryName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Product {
    uuid id
    varchar SubCategoryID
    varchar ProductCode
    varchar ProductName
    varchar DefaultExpenseID
    varchar DefaultUnitID
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ExpenseSubCategory {
    uuid id
    varchar CategoryID
    varchar SubCategoryCode
    varchar SubCategoryName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ExpenseCategory {
    uuid id
    varchar CategoryCode
    varchar CategoryName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Expense {
    uuid id
    varchar SubCategoryID
    varchar ExpenseCode
    varchar ExpenseName
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Employee {
    uuid id
    varchar EmployeeCode
    varchar EmployeeName
    varchar DepartmentID
    varchar PositionID
    varchar Email
    varchar PhoneNumber
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Department {
    uuid id
    varchar DepartmentCode
    varchar DepartmentName
    varchar Active
    varchar ParentDepartmentID
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ApprovalTree {
    uuid id
    varchar TreeName
    varchar Nodes
    varchar ApprovalType
    int Version
    int VoteThreshold
    varchar IsTemplate
    varchar Description
    varchar Active
    uuid PaymentAccountantID
    uuid BuyerID
    varchar ApprovalTreeType
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ApprovalPosition {
    uuid id
    varchar PositionCode
    varchar PositionName
    int DefaultPriority
    decimal DefaultLimit
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ApprovalDetail {
    uuid id
    varchar ApprovalTreeID
    int Priority
    decimal Limit
    varchar ApproverType
    varchar ApproverID
    varchar PositionID
    varchar ApproverName
    int MaxWaitHours
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  ApprovalDelegation {
    uuid id
    varchar FromEmployeeID
    varchar ToEmployeeID
    varchar StartDate
    varchar EndDate
    varchar Reason
    varchar Active
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  UserRole {
    uuid id
    uuid UserID
    uuid RoleID
  }

  User {
    uuid id
    varchar Username
    varchar PasswordHash
    boolean Active
    varchar LastLogin
    uuid EmployeeID
  }

  SystemConfig {
    uuid id
    varchar ConfigKey
    text ConfigValue
    varchar DataType
    varchar Description
  }

  Role {
    uuid id
    varchar RoleCode
    varchar RoleName
  }

  Notification {
    uuid id
    uuid UserID
    varchar Title
    text Message
    boolean IsRead
    varchar ActionUrl
  }

  ModelAccess {
    uuid id
    uuid RoleID
    varchar ModelName
    boolean CanRead
    boolean CanCreate
    boolean CanUpdate
    boolean CanDelete
  }

  JobSchedule {
    uuid id
    varchar JobCode
    varchar JobName
    varchar CronExpression
    boolean Active
    varchar LastRun
    varchar LastStatus
  }

  AuditLog {
    uuid id
    varchar Action
    varchar ModelName
    uuid RecordID
    text OldValues
    text NewValues
    uuid UserID
  }

  Attachment {
    uuid id
    varchar FileName
    varchar FileExtension
    varchar MimeType
    int FileSize
    varchar StoragePath
    varchar ReferenceModel
    uuid ReferenceID
    uuid UploadedBy
  }

  AppMenu {
    uuid id
    uuid ParentID
    varchar Name
    varchar Icon
    varchar RoutePath
    int Sequence
    varchar RolesAllowed
  }

  Period {
    uuid id
    int PeriodCode
    varchar PeriodName
    varchar BeginDate
    varchar EndDate
  }

  ExpenseTransaction {
    uuid id
    uuid ExpenseID
    uuid ExpenseSubCategoryID
    uuid ExpenseCategoryID
    uuid BudgetOwnerID
    uuid ExecutingDepartmentID
    decimal Amount
    uuid ReferenceID
    varchar Status
  }

  BudgetTransferDetail {
    uuid id
    uuid BudgetTransferID
    uuid SourceExpenseID
    uuid DestinationExpenseID
    decimal Amount
  }

  BudgetTransfer {
    uuid id
    uuid TransactionNodeID
    varchar Title
    uuid SourceBudgetPeriodID
    decimal SourceAmount
    uuid DestinationBudgetPeriodID
    decimal DestinationAmount
  }

  BudgetTransaction {
    uuid id
    uuid BudgetPeriodID
    uuid BudgetOwnerID
    uuid ExecutingDepartmentID
    decimal Amount
    varchar Calculation
    varchar Status
    uuid ReferenceID
    varchar Active
  }

  BudgetPeriod {
    uuid id
    int BudgetPeriodCode
    varchar BudgetPeriodName
    uuid PeriodID
    varchar BeginDate
    varchar EndDate
    uuid BudgetID
    decimal AllocatedAmount
    decimal AdjustmentAmount
    decimal EncumberedAmount
    decimal ExpendedAmount
    uuid BudgetManagerID
    varchar OverBudgetPolicy
    varchar Active
  }

  BudgetOwner {
    uuid id
    uuid BudgetID
    uuid DepartmentID
    varchar StartDate
    varchar EndDate
    varchar Active
  }

  BudgetDepartment {
    uuid id
    uuid BudgetID
    uuid DepartmentID
    boolean Active
    varchar StartDate
    varchar EndDate
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  BudgetChangeDetail {
    uuid id
    uuid BudgetChangeID
    uuid ExpenseID
    varchar Calculation
    decimal Amount
  }

  BudgetChange {
    uuid id
    uuid TransactionNodeID
    varchar TransactionSEQ
    varchar Title
    uuid BudgetPeriodID
    decimal Amount
    varchar Status
  }

  BudgetApprovalTree {
    uuid id
    uuid BudgetID
    uuid ApprovalTreeID
    varchar Active
  }

  Budget {
    uuid id
    varchar BudgetCode
    varchar BudgetName
    text Description
    uuid DefaultBudgetManagerID
    varchar DefaultOverBudgetPolicy
    varchar Active
  }

  PaymentDetail {
    uuid id
    uuid PaymentID
    varchar Description
    varchar EmployeeAmount
    varchar AccountantAmount
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Payment {
    uuid id
    uuid TransactionNodeID
    uuid RequestID
    varchar Title
    varchar AdvanceClearingTransaction
    varchar TotalAmount
    varchar AccountantTotalAmount
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  AdvancePayment {
    uuid id
    uuid AdvanceID
    uuid PaymentID
    varchar ClearingAmount
    varchar CurrentRemainingAmount
    varchar NewRemainingAmount
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  AdvanceDetail {
    uuid id
    uuid AdvanceID
    varchar Description
    varchar Amount
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  Advance {
    uuid id
    uuid TransactionNodeID
    uuid RequestID
    varchar Title
    varchar AdvanceAmount
    varchar ClearingAmount
    varchar RemainingClearingAmount
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  AccountingCategoryApprover {
    uuid id
    uuid ExpenseCategoryID
    uuid AccountantUserID
    timestamp CreatedAt
    timestamp UpdatedAt
    uuid CreatedBy
    uuid UpdatedBy
  }

  WorkflowStatusTransition ||--o| Workflow : "has"
  WorkflowStatusTransition ||--o| WorkflowStatus : "has"
  WorkflowStatus ||--o| Workflow : "has"
  WorkflowStatus ||--o| Status : "has"
  WorkflowHistory ||--o| Transaction : "has"
  WorkflowHistory ||--o| WorkflowStatusTransition : "has"
  WorkflowHistory ||--o| WorkflowStatus : "has"
  Status ||--o| StatusCategory : "has"
  TransactionType ||--o| TransactionTypeCategory : "has"
  TransactionLink ||--o| Transaction : "has"
  Transaction ||--o| TransactionType : "has"
  RequestTemplateDetail ||--o| RequestTemplate : "has"
  RequestTemplateDetail ||--o| Product : "has"
  RequestTemplateDetail ||--o| Expense : "has"
  RequestTemplate ||--o| BudgetPeriod : "has"
  RequestTemplate ||--o| ApprovalTree : "has"
  RequestTemplate ||--o{ RequestTemplateDetail : "has"
  RequestDetail ||--o| Request : "has"
  RequestDetail ||--o| Product : "has"
  RequestDetail ||--o| Expense : "has"
  RequestDetail ||--o| Unit : "has"
  Request ||--o| Transaction : "has"
  Request ||--o| Department : "has"
  Request ||--o| BudgetPeriod : "has"
  Request ||--o| ApprovalTree : "has"
  Request ||--o{ RequestDetail : "has"
  ProductUnit ||--o| Product : "has"
  ProductUnit ||--o| Unit : "has"
  ProductSubCategory ||--o| ProductCategory : "has"
  Product ||--o| ProductSubCategory : "has"
  Product ||--o| Expense : "has"
  Product ||--o| Unit : "has"
  ExpenseSubCategory ||--o| ExpenseCategory : "has"
  Expense ||--o| ExpenseSubCategory : "has"
  Employee ||--o| Department : "has"
  Employee ||--o| ApprovalPosition : "has"
  Department ||--o| Department : "has"
  ApprovalDetail ||--o| ApprovalTree : "has"
  ApprovalDetail ||--o| Employee : "has"
  ApprovalDetail ||--o| ApprovalPosition : "has"
  BudgetTransferDetail ||--o| BudgetTransfer : "has"
  BudgetTransfer ||--o| Transaction : "has"
  BudgetTransfer ||--o{ BudgetTransferDetail : "has"
  BudgetPeriod ||--o| Budget : "has"
  BudgetDepartment ||--o| Budget : "has"
  BudgetDepartment ||--o| Department : "has"
  BudgetChangeDetail ||--o| BudgetChange : "has"
  BudgetChange ||--o| Transaction : "has"
  BudgetChange ||--o{ BudgetChangeDetail : "has"
  Budget ||--o{ BudgetDepartment : "has"
  PaymentDetail ||--o| Payment : "has"
  Payment ||--o| Transaction : "has"
  Payment ||--o| Request : "has"
  Payment ||--o{ PaymentDetail : "has"
  AdvancePayment ||--o| Advance : "has"
  AdvancePayment ||--o| Payment : "has"
  AdvanceDetail ||--o| Advance : "has"
  Advance ||--o| Transaction : "has"
  Advance ||--o| Request : "has"
  Advance ||--o{ AdvanceDetail : "has"
  AccountingCategoryApprover ||--o| ExpenseCategory : "has"
  AccountingCategoryApprover ||--o| User : "has"
```
