// Core Entities
import { User } from './core/User.entity';
import { Company } from './core/Company.entity';
import { RefreshToken } from './core/RefreshToken.entity';
import { Role } from './core/Role.entity';
import { UserRole } from './core/UserRole.entity';
import { ModelAccess } from './core/ModelAccess.entity';
import { AppMenu } from './core/AppMenu.entity';
import { SystemConfig } from './core/SystemConfig.entity';
import { Language } from './core/Language.entity';
import { TranslationKey } from './core/TranslationKey.entity';
import { TranslationValue } from './core/TranslationValue.entity';
import { IdempotencyKey } from './core/IdempotencyKey.entity';
import { Attachment } from './core/Attachment.entity';
import { Comment } from './core/Comment.entity';
import { Notification } from './core/Notification.entity';
import { AuditLog } from './core/AuditLog.entity';

// Master Data Entities
import { Department } from './master-data/Department.entity';
import { Employee } from './master-data/Employee.entity';
import { ApprovalPosition } from './master-data/ApprovalPosition.entity';
import { ExpenseCategory } from './master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from './master-data/ExpenseSubCategory.entity';
import { Expense } from './master-data/Expense.entity';
import { ProductCategory } from './master-data/ProductCategory.entity';
import { ProductSubCategory } from './master-data/ProductSubCategory.entity';
import { Product } from './master-data/Product.entity';
import { Unit } from './master-data/Unit.entity';
import { ProductUnit } from './master-data/ProductUnit.entity';
import { ApprovalTree } from './master-data/ApprovalTree.entity';
import { ApprovalDetail } from './master-data/ApprovalDetail.entity';
import { ApprovalDelegation } from './master-data/ApprovalDelegation.entity';

// Budget Entities
import { Budget } from './budget/Budget.entity';
import { Period } from './budget/Period.entity';
import { BudgetPeriod } from './budget/BudgetPeriod.entity';
import { BudgetTransaction } from './budget/BudgetTransaction.entity';
import { ExpenseTransaction } from './budget/ExpenseTransaction.entity';
import { BudgetOwner } from './budget/BudgetOwner.entity';
import { BudgetApprovalTree } from './budget/BudgetApprovalTree.entity';
import { BudgetTransfer } from './budget/BudgetTransfer.entity';
import { BudgetTransferDetail } from './budget/BudgetTransferDetail.entity';
import { BudgetChange } from './budget/BudgetChange.entity';
import { BudgetChangeDetail } from './budget/BudgetChangeDetail.entity';
import { BudgetDepartment } from './budget/BudgetDepartment.entity';

// Transaction Entities
import { TransactionTypeCategory } from './transaction/TransactionTypeCategory.entity';
import { TransactionType } from './transaction/TransactionType.entity';
import { Transaction } from './transaction/Transaction.entity';
import { TransactionLink } from './transaction/TransactionLink.entity';
import { TransactionAuditLog } from './transaction/TransactionAuditLog.entity';
import { TransactionWatcher } from './transaction/TransactionWatcher.entity';

// Workflow Entities
import { Status } from './workflow/Status.entity';
import { StatusCategory } from './workflow/StatusCategory.entity';
import { Workflow } from './workflow/Workflow.entity';
import { WorkflowStatus } from './workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from './workflow/WorkflowStatusTransition.entity';
import { WorkflowHistory } from './workflow/WorkflowHistory.entity';
import { WorkflowScriptRegistry } from './workflow/WorkflowScriptRegistry.entity';
import { WorkflowVersionSnapshot } from './workflow/WorkflowVersionSnapshot.entity';
import { WorkflowPropertyDictionary } from './workflow/WorkflowPropertyDictionary.entity';

// Request Entities
import { Request } from './request/Request.entity';
import { RequestDetail } from './request/RequestDetail.entity';
import { RequestTemplate } from './request/RequestTemplate.entity';
import { RequestTemplateDetail } from './request/RequestTemplateDetail.entity';

// Advance & Payment Entities
import { Advance } from './advance/Advance.entity';
import { Payment } from './payment/Payment.entity';
import { PaymentDetail } from './payment/PaymentDetail.entity';
import { PaymentProfile } from './payment/PaymentProfile.entity';
import { PaymentRequest } from './payment/PaymentRequest.entity';
import { AdvancePayment } from './advance/AdvancePayment.entity';
import { AdvanceRefund } from './advance/AdvanceRefund.entity';
import { AccountingCategoryApprover } from './advance/AccountingCategoryApprover.entity';

// Payroll Entities
import { Payroll } from './payroll/Payroll.entity';
import { PayrollDetail } from './payroll/PayrollDetail.entity';

// Notification Entities
import { NotificationEvent } from './notification/NotificationEvent.entity';
import { NotificationScheme } from './notification/NotificationScheme.entity';
import { NotificationRule } from './notification/NotificationRule.entity';
import { NotificationTemplate } from './notification/NotificationTemplate.entity';
import { EmailDeliveryLog } from './notification/EmailDeliveryLog.entity';

export {
  User,
  Role,
  UserRole,
  ModelAccess,
  AppMenu,
  SystemConfig,
  Language,
  TranslationKey,
  TranslationValue,
  IdempotencyKey,
  Attachment,
  Comment,
  Notification,
  AuditLog,
  Department,
  Employee,
  ApprovalPosition,
  ExpenseCategory,
  ExpenseSubCategory,
  Expense,
  ProductCategory,
  ProductSubCategory,
  Product,
  Unit,
  ProductUnit,
  ApprovalTree,
  ApprovalDetail,
  ApprovalDelegation,
  Budget,
  Period,
  BudgetPeriod,
  BudgetTransaction,
  ExpenseTransaction,
  BudgetOwner,
  BudgetApprovalTree,
  BudgetTransfer,
  BudgetTransferDetail,
  BudgetChange,
  BudgetChangeDetail,
  BudgetDepartment,
  TransactionTypeCategory,
  TransactionType,
  Transaction,
  TransactionLink,
  TransactionAuditLog,
  TransactionWatcher,
  Status,
  StatusCategory,
  Workflow,
  WorkflowStatus,
  WorkflowStatusTransition,
  WorkflowHistory,
  WorkflowScriptRegistry,
  WorkflowVersionSnapshot,
  WorkflowPropertyDictionary,
  Request,
  RequestDetail,
  RequestTemplate,
  RequestTemplateDetail,
  Advance,
  Payment,
  PaymentDetail,
  PaymentProfile,
  PaymentRequest,
  AdvancePayment,
  AdvanceRefund,
  AccountingCategoryApprover,
  Payroll,
  PayrollDetail,
  NotificationEvent,
  NotificationScheme,
  NotificationRule,
  NotificationTemplate,
  EmailDeliveryLog,
};

export const ALL_ENTITIES = [
  Company,
  RefreshToken,
  User,
  Role,
  UserRole,
  ModelAccess,
  AppMenu,
  SystemConfig,
  Language,
  TranslationKey,
  TranslationValue,
  IdempotencyKey,
  Attachment,
  Comment,
  Notification,
  AuditLog,
  Department,
  Employee,
  ApprovalPosition,
  ExpenseCategory,
  ExpenseSubCategory,
  Expense,
  ProductCategory,
  ProductSubCategory,
  Product,
  Unit,
  ProductUnit,
  ApprovalTree,
  ApprovalDetail,
  ApprovalDelegation,
  Period,
  Budget,
  BudgetPeriod,
  BudgetTransaction,
  ExpenseTransaction,
  BudgetOwner,
  BudgetApprovalTree,
  BudgetTransfer,
  BudgetTransferDetail,
  BudgetChange,
  BudgetChangeDetail,
  BudgetDepartment,
  TransactionTypeCategory,
  TransactionType,
  Transaction,
  TransactionLink,
  TransactionAuditLog,
  TransactionWatcher,
  Status,
  StatusCategory,
  Workflow,
  WorkflowStatus,
  WorkflowStatusTransition,
  WorkflowHistory,
  WorkflowScriptRegistry,
  WorkflowVersionSnapshot,
  WorkflowPropertyDictionary,
  Request,
  RequestDetail,
  RequestTemplate,
  RequestTemplateDetail,
  Advance,
  Payment,
  PaymentDetail,
  PaymentProfile,
  PaymentRequest,
  AdvancePayment,
  AdvanceRefund,
  AccountingCategoryApprover,
  Payroll,
  PayrollDetail,
  NotificationEvent,
  NotificationScheme,
  NotificationRule,
  NotificationTemplate,
  EmailDeliveryLog,
];
