/**
 * InitBaseline — Generated via better-sqlite3 :memory: with ALL_ENTITIES (506 lines).
 * Dialect: sqlite (varchar PK, datetime('now')) — PG-compatible via varchar→uuid helper (caseInsensitiveLike) + temporary_* FK pattern.
 * PG-strict alternative: run DB_TYPE=postgres ephemeral PG16 + npm run migration:generate -- -n InitBaselinePG to get uuid/timestamp, then compare 138 tables.
 * Kept sqlite baseline for :memory: CI speed; PG boot verified via helper, not native uuid type.
 */
import { MigrationInterface, QueryRunner } from 'typeorm';
import { runDialectSql } from '../utils/migration-dialect.util';

export class InitBaseline1787400000000 implements MigrationInterface {
  name = 'InitBaseline1787400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (queryRunner.connection.options.type === 'postgres') {
      await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    }
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "User" ("id" varchar PRIMARY KEY NOT NULL, "Username" varchar(255) NOT NULL, "PasswordHash" varchar(255) NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "LastLogin" datetime, "EmployeeID" varchar, "Email" varchar(255), "PhoneNumber" varchar(50), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_ec04e2d5ee25370b44efa55619d" UNIQUE ("Username"), CONSTRAINT "UQ_36782543f654cbfa0ebbc5cecb5" UNIQUE ("EmployeeID"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Role" ("id" varchar PRIMARY KEY NOT NULL, "RoleCode" varchar(50) NOT NULL, "RoleName" varchar(255), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_b3b7ff8a796626e4a5e288ee97f" UNIQUE ("RoleCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "UserRole" ("id" varchar PRIMARY KEY NOT NULL, "UserID" varchar NOT NULL, "RoleID" varchar NOT NULL)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ModelAccess" ("id" varchar PRIMARY KEY NOT NULL, "RoleID" varchar NOT NULL, "ModelName" varchar(255) NOT NULL, "CanRead" boolean NOT NULL DEFAULT (0), "CanCreate" boolean NOT NULL DEFAULT (0), "CanUpdate" boolean NOT NULL DEFAULT (0), "CanDelete" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AppMenu" ("id" varchar PRIMARY KEY NOT NULL, "ParentID" varchar, "Name" varchar(255) NOT NULL, "Icon" varchar(50), "RoutePath" varchar(255), "Sequence" integer NOT NULL DEFAULT (0), "RolesAllowed" varchar(500), "Active" boolean NOT NULL DEFAULT (1), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "SystemConfig" ("id" varchar PRIMARY KEY NOT NULL, "ConfigKey" varchar(255) NOT NULL, "ConfigValue" text NOT NULL, "DataType" varchar(50) NOT NULL, "Description" varchar(500), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_691fbb38559542a8945678b86d3" UNIQUE ("ConfigKey"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Language" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "code" varchar(10) NOT NULL, "name" varchar(50) NOT NULL, "isActive" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_5f94ac0a26192e198588241fa39" UNIQUE ("code"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TranslationKey" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "key" varchar(255) NOT NULL, CONSTRAINT "UQ_02bccbe3c103aa2af6097973960" UNIQUE ("key"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TranslationValue" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "keyId" varchar NOT NULL, "languageId" varchar NOT NULL, "value" text NOT NULL)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "IdempotencyKey" ("id" varchar(255) PRIMARY KEY NOT NULL, "status" varchar(20) NOT NULL DEFAULT ('PROCESSING'), "response" text, "expiresAt" bigint NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Attachment" ("id" varchar PRIMARY KEY NOT NULL, "FileName" varchar(500) NOT NULL, "FileExtension" varchar(20), "MimeType" varchar(100), "FileSize" integer, "StoragePath" varchar(1000) NOT NULL, "ReferenceModel" varchar(255), "ReferenceID" varchar, "UploadedBy" varchar NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Comment" ("id" varchar PRIMARY KEY NOT NULL, "Content" text NOT NULL, "ReferenceModel" varchar(255) NOT NULL, "ReferenceID" varchar NOT NULL, "AuthorID" varchar NOT NULL, "Mentions" text, "IsDeleted" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Notification" ("id" varchar PRIMARY KEY NOT NULL, "UserID" varchar NOT NULL, "Title" varchar(500) NOT NULL, "Message" text, "IsRead" boolean NOT NULL DEFAULT (0), "ActionUrl" varchar(500), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AuditLog" ("id" varchar PRIMARY KEY NOT NULL, "Action" varchar(50) NOT NULL, "ModelName" varchar(255) NOT NULL, "RecordID" varchar NOT NULL, "OldValues" text, "NewValues" text, "UserID" varchar NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "JobSchedule" ("id" varchar PRIMARY KEY NOT NULL, "JobCode" varchar(255) NOT NULL, "JobName" varchar(500), "CronExpression" varchar(50) NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "LastRun" datetime, "LastStatus" varchar(50), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_dc7bc93b997416c39ac1229fd4e" UNIQUE ("JobCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Department" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "DepartmentCode" varchar NOT NULL, "DepartmentName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "ParentDepartmentID" varchar, CONSTRAINT "UQ_000b9dffd073202a65a6b79f6ec" UNIQUE ("DepartmentCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ApprovalPosition" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PositionCode" varchar NOT NULL, "PositionName" varchar NOT NULL, "DefaultPriority" integer NOT NULL DEFAULT (100), "DefaultLimit" decimal(18,2) NOT NULL DEFAULT (0), "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_481efa8ee61b8f79bb36c73a2c5" UNIQUE ("PositionCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Employee" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "EmployeeCode" varchar NOT NULL, "EmployeeName" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "PositionID" varchar, "Email" varchar, "PhoneNumber" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_e1e4b80a3a8363784680807f3dc" UNIQUE ("EmployeeCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ExpenseCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryCode" varchar NOT NULL, "CategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_91221a53679efb6674ae9ef4c1f" UNIQUE ("CategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ExpenseSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_4f23f3a66acca4a453018b9277a" UNIQUE ("SubCategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Expense" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar, "ExpenseCode" varchar NOT NULL, "ExpenseName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_acb6319f9e6e070eac33a385954" UNIQUE ("ExpenseCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ProductCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryCode" varchar NOT NULL, "CategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_f7c5348af9073890741a371f4e4" UNIQUE ("CategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ProductSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_d06c8c943c2ab5b3080cb440053" UNIQUE ("SubCategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Unit" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "UnitCode" varchar NOT NULL, "UnitName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_97ba17c538c68b0d98a47bb9dac" UNIQUE ("UnitCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Product" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar NOT NULL, "ProductCode" varchar NOT NULL, "ProductName" varchar NOT NULL, "DefaultExpenseID" varchar, "DefaultUnitID" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_54cd52fbe400f4aae37c0a26ab3" UNIQUE ("ProductCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ProductUnit" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ProductID" varchar NOT NULL, "UnitID" varchar NOT NULL, "BeginDate" date, "EndDate" date, "ConversionRate" decimal(18,2) NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ApprovalTree" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TreeName" varchar NOT NULL, "Nodes" text DEFAULT ('{}'), "ApprovalType" varchar(20) NOT NULL DEFAULT ('ORG'), "Version" integer NOT NULL DEFAULT (1), "VoteThreshold" integer, "IsTemplate" boolean NOT NULL DEFAULT (0), "Description" varchar(500), "Active" boolean NOT NULL DEFAULT (1), "PaymentAccountantID" varchar, "BuyerID" varchar, "ApprovalTreeType" varchar(50) NOT NULL DEFAULT ('DEPARTMENT'))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ApprovalDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ApprovalTreeID" varchar NOT NULL, "Priority" integer NOT NULL, "Limit" decimal(18,2) NOT NULL DEFAULT (0), "ApproverType" varchar(20) NOT NULL, "ApproverID" varchar, "PositionID" varchar, "ApproverName" varchar(500), "MaxWaitHours" integer, "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ApprovalDelegation" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "FromEmployeeID" varchar NOT NULL, "ToEmployeeID" varchar NOT NULL, "StartDate" date NOT NULL, "EndDate" date NOT NULL, "Reason" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetDepartment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetID" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "StartDate" date NOT NULL, "EndDate" date NOT NULL DEFAULT ('2099-12-31'))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Budget" ("id" varchar PRIMARY KEY NOT NULL, "BudgetCode" varchar(50) NOT NULL, "BudgetName" varchar(255) NOT NULL, "Description" text, "DefaultBudgetManagerID" varchar, "DefaultOverBudgetPolicy" varchar(50) NOT NULL DEFAULT ('HARD_BLOCK'), "Active" boolean NOT NULL DEFAULT (1), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_f0ef714b0698bddfc5ae4b1782b" UNIQUE ("BudgetCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Period" ("id" varchar PRIMARY KEY NOT NULL, "PeriodCode" integer, "PeriodName" varchar(500), "BeginDate" date, "EndDate" date, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetPeriod" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetPeriodCode" integer, "BudgetPeriodName" varchar(500), "PeriodID" varchar, "BeginDate" date, "EndDate" date, "BudgetID" varchar NOT NULL, "AllocatedAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdjustmentAmount" decimal(18,3) NOT NULL DEFAULT (0), "ReservedAmount" decimal(18,3) NOT NULL DEFAULT (0), "PayableAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdvancedAmount" decimal(18,3) NOT NULL DEFAULT (0), "CommittedAmount" decimal(18,3) NOT NULL DEFAULT (0), "BudgetManagerID" varchar, "OverBudgetPolicy" varchar(50), "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_f538d1f11c2217e9253cd905bf" ON "BudgetPeriod" ("PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_dde9718a844b1b9a48cf96ba96" ON "BudgetPeriod" ("BudgetID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_136e2abfb65bf9a468522d8e12" ON "BudgetPeriod" ("BudgetID", "PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetTransaction" ("id" varchar PRIMARY KEY NOT NULL, "BudgetPeriodID" varchar NOT NULL, "BudgetOwnerID" varchar, "ExecutingDepartmentID" varchar, "Amount" decimal(18,3) NOT NULL, "Calculation" varchar(1) NOT NULL, "Status" varchar(50) NOT NULL, "ReferenceID" varchar, "Active" boolean NOT NULL DEFAULT (1), "TransactionDate" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_b3bd4a7ac6ac41f9eb83dc3c88" ON "BudgetTransaction" ("BudgetPeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_b169a7f8082a9b912489abf9c5" ON "BudgetTransaction" ("BudgetOwnerID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_abc601712fbaf36c124b07860c" ON "BudgetTransaction" ("ExecutingDepartmentID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_9b99b1d57e61aeaca7ebbb700b" ON "BudgetTransaction" ("ReferenceID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ExpenseTransaction" ("id" varchar PRIMARY KEY NOT NULL, "ExpenseID" varchar, "ExpenseSubCategoryID" varchar, "ExpenseCategoryID" varchar, "BudgetOwnerID" varchar, "ExecutingDepartmentID" varchar, "Amount" decimal(18,3) NOT NULL, "ReferenceID" varchar, "Status" varchar(50) NOT NULL, "TransactionDate" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_397c66c88c03255ebb57f6497c" ON "ExpenseTransaction" ("ReferenceID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetOwner" ("id" varchar PRIMARY KEY NOT NULL, "BudgetID" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "StartDate" date, "EndDate" date, "Active" boolean NOT NULL DEFAULT (1), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetApprovalTree" ("id" varchar PRIMARY KEY NOT NULL, "BudgetID" varchar NOT NULL, "ApprovalTreeID" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetTransferDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetTransferID" varchar NOT NULL, "SourceExpenseID" varchar NOT NULL, "DestinationExpenseID" varchar NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionWatcher" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar NOT NULL, "UserID" varchar NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "UQ_Transaction_User" ON "TransactionWatcher" ("TransactionID", "UserID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionTypeCategory" ("id" varchar PRIMARY KEY NOT NULL, "CategoryCode" varchar(255) NOT NULL, "CategoryName" varchar(500))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionType" ("id" varchar PRIMARY KEY NOT NULL, "TransactionTypeCode" varchar(255) NOT NULL, "TransactionTypeName" varchar(500), "CategoryID" varchar, "CurrentSEQ" integer NOT NULL DEFAULT (0), "IncrementSEQ" integer NOT NULL DEFAULT (1), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "TargetEntity" varchar(100), "PayloadSchema" text, "PaymentBehavior" varchar(50), "AllowAdvanceClearing" boolean NOT NULL DEFAULT (0), "NotificationSchemeID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "StatusCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryCode" varchar(255) NOT NULL, "CategoryName" varchar(500), "BackgroundColor" varchar(50), "BorderColor" varchar(50), "TextColor" varchar(50), "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Status" ("id" varchar PRIMARY KEY NOT NULL, "StatusCode" varchar(255) NOT NULL, "StatusName" varchar(500), "CategoryID" varchar, "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Workflow" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowCode" varchar(255) NOT NULL, "WorkflowName" varchar(500))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowStatus" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "IsInitial" boolean, "IsFinal" boolean, "PropertiesJSON" text)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Transaction" ("id" varchar PRIMARY KEY NOT NULL, "SEQ" integer, "TransactionSEQ" varchar(255), "ReferenceID" varchar, "TransactionTypeID" varchar, "TransactionTypeCode" varchar(255), "TransactionTypeName" varchar(500), "Title" varchar(500), "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime DEFAULT (datetime('now')), "CreatedBy" varchar(255), "CurrentApproverID" varchar, "AdditionalApprovers" text, "CurrentAssigneeID" varchar, "AssigneeChangedAt" datetime, "ApprovalTreeID" varchar, "CurrentPriority" integer NOT NULL DEFAULT (0), "ApprovalTreeVersion" integer, "ApprovalType" varchar(20), "ApprovalResult" varchar(20), "CostApprovalTreeID" varchar, "CompanyID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "IDX_e0a283988e7c90777a5fc19813" ON "Transaction" ("TransactionSEQ") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetTransfer" ("id" varchar PRIMARY KEY NOT NULL, "TransactionNodeID" varchar, "Title" varchar(500), "SourceBudgetPeriodID" varchar NOT NULL, "SourceAmount" decimal(18,3) NOT NULL DEFAULT (0), "DestinationBudgetPeriodID" varchar NOT NULL, "DestinationAmount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetChangeDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetChangeID" varchar NOT NULL, "ExpenseID" varchar NOT NULL, "Calculation" varchar(10) NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetChange" ("id" varchar PRIMARY KEY NOT NULL, "TransactionNodeID" varchar, "TransactionSEQ" varchar(255), "Title" varchar(500), "BudgetPeriodID" varchar NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "Status" varchar(50) NOT NULL DEFAULT ('DRAFT'), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionLink" ("id" varchar PRIMARY KEY NOT NULL, "SourceID" varchar, "SourceReferenceID" varchar, "SourceTypeID" varchar, "SourceTransactionSEQ" varchar(255), "DestinationID" varchar, "DestinationReferenceID" varchar, "DestinationTypeID" varchar, "DestinationTransactionSEQ" varchar(255))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionAuditLog" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar NOT NULL, "EntityType" varchar(100) NOT NULL, "ActionType" varchar(50) NOT NULL, "ActionByID" varchar, "ActionByName" varchar(255), "ChangesJSON" text, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowStatusTransition" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "ScreenCode" varchar(255), "PropertiesJSON" text)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowHistory" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar, "TransitionID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "FromStatusName" varchar(500), "ToStatusName" varchar(500), "Comment" varchar(2000), "CreatedBy" varchar(255), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowScriptRegistry" ("id" varchar PRIMARY KEY NOT NULL, "ScriptCode" varchar(255) NOT NULL, "ScriptName" varchar(500), "Description" text, "ScriptType" varchar(50), "ScriptContent" text, "Active" boolean NOT NULL DEFAULT (1), "IsSystem" boolean DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowPropertyDictionary" ("id" varchar PRIMARY KEY NOT NULL, "PropertyKey" varchar(255) NOT NULL, "DataType" varchar(50), "Description" varchar(500), "DefaultValue" varchar(500))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "RequestID" varchar NOT NULL, "SEQ" integer, "Description" varchar(500), "ProductID" varchar, "ExpenseID" varchar, "UnitID" varchar, "Price" numeric(18,2) NOT NULL DEFAULT (0), "Quantity" numeric(10,2) NOT NULL DEFAULT (0), "Amount" numeric(18,2) NOT NULL DEFAULT (0), "QuantityRemaining" numeric(10,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Request" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "Title" varchar(255) NOT NULL, "RequesterID" varchar, "DepartmentID" varchar, "BudgetPeriodID" varchar, "ApprovalTreeID" varchar, "BuyerID" varchar, "TemplateID" varchar, "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountPaid" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountRemaining" numeric(18,2) NOT NULL DEFAULT (0), "CompanyID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_32b9dca1a8a070663eec9ea830" ON "Request" ("TransactionNodeID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_9ddb5ce70c7386936797cf0aa0" ON "Request" ("RequesterID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_2abb737997ecea2065f187245d" ON "Request" ("DepartmentID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ad671a9cc2b3ed1dfeec637404" ON "Request" ("BudgetPeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_17fbedeb631e7aa935d0d81b79" ON "Request" ("ApprovalTreeID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ccb3d936f436712adcd7494da9" ON "Request" ("BuyerID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_4e237886e4d0367439698a8fac" ON "Request" ("TemplateID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestTemplateDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateID" varchar NOT NULL, "ProductID" varchar, "ExpenseID" varchar, "DefaultPrice" numeric(18,2) DEFAULT (0), "DefaultQuantity" numeric(10,2) DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestTemplate" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateCode" varchar(255) NOT NULL, "TemplateName" varchar(500), "BudgetPeriodID" varchar, "ApprovalTreeID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Advance" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "BudgetPeriodID" varchar, "Title" varchar(255) NOT NULL, "Description" varchar(1000), "AdvanceAmount" numeric(18,2) NOT NULL DEFAULT (0), "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "RemainingClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedClearingDate" date, "RequesterID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "PaymentDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "ExpenseID" varchar, "Description" varchar(500), "EmployeeAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantAmount" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "PaymentProfile" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ContractID" varchar, "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "PaidAmount" numeric(18,2) NOT NULL DEFAULT (0), "RemainingAmount" numeric(18,2) NOT NULL DEFAULT (0), "Status" varchar(50) NOT NULL DEFAULT ('ACTIVE'))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Payment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "RequesterID" varchar, "RequestID" varchar, "BudgetPeriodID" varchar, "PaymentProfileID" varchar, "PaymentType" varchar(50) NOT NULL DEFAULT ('DIRECT_EXPENSE'), "Title" varchar(255) NOT NULL, "AdvanceClearingTransaction" boolean NOT NULL DEFAULT (0), "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantTotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalReservedConsumed" numeric(18,2) NOT NULL DEFAULT (0), "TotalAvailableConsumed" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedPaymentDate" date)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "PaymentRequest" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "RequestID" varchar, "AmountFromReserved" numeric(18,2) NOT NULL DEFAULT (0), "AmountFromAvailable" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AdvancePayment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "AdvanceID" varchar NOT NULL, "PaymentID" varchar NOT NULL, "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "CurrentRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0), "NewRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AdvanceRefund" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AdvanceID" varchar NOT NULL, "Title" varchar(255) NOT NULL, "Amount" numeric(18,2) NOT NULL DEFAULT (0), "RefundDate" datetime, "Method" varchar(50), "Reason" varchar(500), "CreatedByID" varchar, "RequesterID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AccountingCategoryApprover" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ExpenseCategoryID" varchar NOT NULL, "AccountantUserID" varchar NOT NULL)`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "NotificationEvent" ("id" varchar PRIMARY KEY NOT NULL, "EventCode" varchar(100) NOT NULL, "EventName" varchar(255) NOT NULL, "Type" varchar(50) NOT NULL DEFAULT ('WORKFLOW'), "Description" text, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_14bb2b2397ce5411004d9b8bf60" UNIQUE ("EventCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "NotificationRule" ("id" varchar PRIMARY KEY NOT NULL, "SchemeID" varchar NOT NULL, "EventCode" varchar(100) NOT NULL, "RecipientType" varchar(50) NOT NULL, "RecipientValue" varchar(255), "Channel" varchar(20) NOT NULL, "TemplateCode" varchar(100) NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "NotificationScheme" ("id" varchar PRIMARY KEY NOT NULL, "SchemeName" varchar(255) NOT NULL, "Description" text, "IsDefault" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "NotificationTemplate" ("TemplateCode" varchar(100) PRIMARY KEY NOT NULL, "TemplateName" varchar(255) NOT NULL, "Channel" varchar(20) NOT NULL, "TitleTemplate" varchar(500), "BodyTemplate" text NOT NULL, "IsPreset" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "EmailDeliveryLog" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar, "RecipientEmail" varchar(255) NOT NULL, "Subject" varchar(500) NOT NULL, "TemplateCode" varchar(100) NOT NULL, "Channel" varchar(20) NOT NULL DEFAULT ('EMAIL'), "Status" varchar(20) NOT NULL DEFAULT ('PENDING'), "ErrorMessage" text, "SentAt" datetime, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_96da08038cb1d77d7f38fc3cea" ON "EmailDeliveryLog" ("TransactionID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_e5f98f002754c44e3299381f86" ON "EmailDeliveryLog" ("Status") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_TranslationValue" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "keyId" varchar NOT NULL, "languageId" varchar NOT NULL, "value" text NOT NULL, CONSTRAINT "FK_476714ff9c9e90369391f5d33d4" FOREIGN KEY ("keyId") REFERENCES "TranslationKey" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_4fff89cf920aed57b35b2839754" FOREIGN KEY ("languageId") REFERENCES "Language" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_TranslationValue"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "keyId", "languageId", "value") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "keyId", "languageId", "value" FROM "TranslationValue"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "TranslationValue"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_TranslationValue" RENAME TO "TranslationValue"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Comment" ("id" varchar PRIMARY KEY NOT NULL, "Content" text NOT NULL, "ReferenceModel" varchar(255) NOT NULL, "ReferenceID" varchar NOT NULL, "AuthorID" varchar NOT NULL, "Mentions" text, "IsDeleted" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_825f3e42adb1fcd5bd4f3ac2256" FOREIGN KEY ("AuthorID") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Comment"("id", "Content", "ReferenceModel", "ReferenceID", "AuthorID", "Mentions", "IsDeleted", "CreatedAt") SELECT "id", "Content", "ReferenceModel", "ReferenceID", "AuthorID", "Mentions", "IsDeleted", "CreatedAt" FROM "Comment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Comment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Comment" RENAME TO "Comment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Employee" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "EmployeeCode" varchar NOT NULL, "EmployeeName" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "PositionID" varchar, "Email" varchar, "PhoneNumber" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_e1e4b80a3a8363784680807f3dc" UNIQUE ("EmployeeCode"), CONSTRAINT "FK_55193e0e50ea797f497a05b72e2" FOREIGN KEY ("DepartmentID") REFERENCES "Department" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_9943f281ea61fad2cb9ede3b78e" FOREIGN KEY ("PositionID") REFERENCES "ApprovalPosition" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Employee"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "EmployeeCode", "EmployeeName", "DepartmentID", "PositionID", "Email", "PhoneNumber", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "EmployeeCode", "EmployeeName", "DepartmentID", "PositionID", "Email", "PhoneNumber", "Active" FROM "Employee"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Employee"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Employee" RENAME TO "Employee"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_ExpenseSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_4f23f3a66acca4a453018b9277a" UNIQUE ("SubCategoryCode"), CONSTRAINT "FK_3782d2c328df1e9aae1214340dd" FOREIGN KEY ("CategoryID") REFERENCES "ExpenseCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_ExpenseSubCategory"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active" FROM "ExpenseSubCategory"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "ExpenseSubCategory"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_ExpenseSubCategory" RENAME TO "ExpenseSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Expense" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar, "ExpenseCode" varchar NOT NULL, "ExpenseName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_acb6319f9e6e070eac33a385954" UNIQUE ("ExpenseCode"), CONSTRAINT "FK_a6e87f5080e1bfbcff6b8f72659" FOREIGN KEY ("SubCategoryID") REFERENCES "ExpenseSubCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Expense"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ExpenseCode", "ExpenseName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ExpenseCode", "ExpenseName", "Active" FROM "Expense"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Expense"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Expense" RENAME TO "Expense"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_ProductSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_d06c8c943c2ab5b3080cb440053" UNIQUE ("SubCategoryCode"), CONSTRAINT "FK_b4becd02a0978d1d7389dd04804" FOREIGN KEY ("CategoryID") REFERENCES "ProductCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_ProductSubCategory"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active" FROM "ProductSubCategory"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "ProductSubCategory"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_ProductSubCategory" RENAME TO "ProductSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Product" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar NOT NULL, "ProductCode" varchar NOT NULL, "ProductName" varchar NOT NULL, "DefaultExpenseID" varchar, "DefaultUnitID" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_54cd52fbe400f4aae37c0a26ab3" UNIQUE ("ProductCode"), CONSTRAINT "FK_01235f70abc273147b882d00106" FOREIGN KEY ("SubCategoryID") REFERENCES "ProductSubCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_ba93c95050a449ad7323c6ae278" FOREIGN KEY ("DefaultExpenseID") REFERENCES "Expense" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_2b7d67a1407e11df9cea9814813" FOREIGN KEY ("DefaultUnitID") REFERENCES "Unit" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Product"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ProductCode", "ProductName", "DefaultExpenseID", "DefaultUnitID", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ProductCode", "ProductName", "DefaultExpenseID", "DefaultUnitID", "Active" FROM "Product"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Product"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Product" RENAME TO "Product"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_ProductUnit" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ProductID" varchar NOT NULL, "UnitID" varchar NOT NULL, "BeginDate" date, "EndDate" date, "ConversionRate" decimal(18,2) NOT NULL DEFAULT (1), CONSTRAINT "FK_34af19feca895669519a473b1a0" FOREIGN KEY ("ProductID") REFERENCES "Product" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_dc2ead1a16097f92c85f8f5eee9" FOREIGN KEY ("UnitID") REFERENCES "Unit" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_ProductUnit"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ProductID", "UnitID", "BeginDate", "EndDate", "ConversionRate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ProductID", "UnitID", "BeginDate", "EndDate", "ConversionRate" FROM "ProductUnit"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "ProductUnit"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_ProductUnit" RENAME TO "ProductUnit"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_ApprovalDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ApprovalTreeID" varchar NOT NULL, "Priority" integer NOT NULL, "Limit" decimal(18,2) NOT NULL DEFAULT (0), "ApproverType" varchar(20) NOT NULL, "ApproverID" varchar, "PositionID" varchar, "ApproverName" varchar(500), "MaxWaitHours" integer, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "FK_671faf538456b0c6dc2ce1dfcf3" FOREIGN KEY ("ApprovalTreeID") REFERENCES "ApprovalTree" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_3bf0d7d474429f1b27e61227317" FOREIGN KEY ("ApproverID") REFERENCES "Employee" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_ab6bcc3f6cd2019b256b83be18d" FOREIGN KEY ("PositionID") REFERENCES "ApprovalPosition" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_ApprovalDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ApprovalTreeID", "Priority", "Limit", "ApproverType", "ApproverID", "PositionID", "ApproverName", "MaxWaitHours", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ApprovalTreeID", "Priority", "Limit", "ApproverType", "ApproverID", "PositionID", "ApproverName", "MaxWaitHours", "Active" FROM "ApprovalDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "ApprovalDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_ApprovalDetail" RENAME TO "ApprovalDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_BudgetDepartment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetID" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "StartDate" date NOT NULL, "EndDate" date NOT NULL DEFAULT ('2099-12-31'), CONSTRAINT "FK_65892a172119191857edb9c2cc5" FOREIGN KEY ("BudgetID") REFERENCES "Budget" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_c7b33f827ab570bf27931f6f277" FOREIGN KEY ("DepartmentID") REFERENCES "Department" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_BudgetDepartment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetID", "DepartmentID", "Active", "StartDate", "EndDate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetID", "DepartmentID", "Active", "StartDate", "EndDate" FROM "BudgetDepartment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetDepartment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_BudgetDepartment" RENAME TO "BudgetDepartment"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_f538d1f11c2217e9253cd905bf"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_dde9718a844b1b9a48cf96ba96"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_136e2abfb65bf9a468522d8e12"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_BudgetPeriod" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetPeriodCode" integer, "BudgetPeriodName" varchar(500), "PeriodID" varchar, "BeginDate" date, "EndDate" date, "BudgetID" varchar NOT NULL, "AllocatedAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdjustmentAmount" decimal(18,3) NOT NULL DEFAULT (0), "ReservedAmount" decimal(18,3) NOT NULL DEFAULT (0), "PayableAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdvancedAmount" decimal(18,3) NOT NULL DEFAULT (0), "CommittedAmount" decimal(18,3) NOT NULL DEFAULT (0), "BudgetManagerID" varchar, "OverBudgetPolicy" varchar(50), "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "FK_f538d1f11c2217e9253cd905bf3" FOREIGN KEY ("PeriodID") REFERENCES "Period" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_dde9718a844b1b9a48cf96ba96b" FOREIGN KEY ("BudgetID") REFERENCES "Budget" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_BudgetPeriod"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetPeriodCode", "BudgetPeriodName", "PeriodID", "BeginDate", "EndDate", "BudgetID", "AllocatedAmount", "AdjustmentAmount", "ReservedAmount", "PayableAmount", "AdvancedAmount", "CommittedAmount", "BudgetManagerID", "OverBudgetPolicy", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetPeriodCode", "BudgetPeriodName", "PeriodID", "BeginDate", "EndDate", "BudgetID", "AllocatedAmount", "AdjustmentAmount", "ReservedAmount", "PayableAmount", "AdvancedAmount", "CommittedAmount", "BudgetManagerID", "OverBudgetPolicy", "Active" FROM "BudgetPeriod"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetPeriod"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_BudgetPeriod" RENAME TO "BudgetPeriod"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_f538d1f11c2217e9253cd905bf" ON "BudgetPeriod" ("PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_dde9718a844b1b9a48cf96ba96" ON "BudgetPeriod" ("BudgetID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_136e2abfb65bf9a468522d8e12" ON "BudgetPeriod" ("BudgetID", "PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_BudgetTransferDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetTransferID" varchar NOT NULL, "SourceExpenseID" varchar NOT NULL, "DestinationExpenseID" varchar NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_78260f28a7553b60d35527ee8f1" FOREIGN KEY ("BudgetTransferID") REFERENCES "BudgetTransfer" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_BudgetTransferDetail"("id", "BudgetTransferID", "SourceExpenseID", "DestinationExpenseID", "Amount", "CreatedAt", "UpdatedAt") SELECT "id", "BudgetTransferID", "SourceExpenseID", "DestinationExpenseID", "Amount", "CreatedAt", "UpdatedAt" FROM "BudgetTransferDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetTransferDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_BudgetTransferDetail" RENAME TO "BudgetTransferDetail"`,
    );
    await runDialectSql(queryRunner, `DROP INDEX "UQ_Transaction_User"`);
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_TransactionWatcher" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar NOT NULL, "UserID" varchar NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_88d62cc6c0040190602d92c8d89" FOREIGN KEY ("TransactionID") REFERENCES "Transaction" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_5c481e822190894ed11a4b3a848" FOREIGN KEY ("UserID") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_TransactionWatcher"("id", "TransactionID", "UserID", "CreatedAt") SELECT "id", "TransactionID", "UserID", "CreatedAt" FROM "TransactionWatcher"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "TransactionWatcher"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_TransactionWatcher" RENAME TO "TransactionWatcher"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "UQ_Transaction_User" ON "TransactionWatcher" ("TransactionID", "UserID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_TransactionType" ("id" varchar PRIMARY KEY NOT NULL, "TransactionTypeCode" varchar(255) NOT NULL, "TransactionTypeName" varchar(500), "CategoryID" varchar, "CurrentSEQ" integer NOT NULL DEFAULT (0), "IncrementSEQ" integer NOT NULL DEFAULT (1), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "TargetEntity" varchar(100), "PayloadSchema" text, "PaymentBehavior" varchar(50), "AllowAdvanceClearing" boolean NOT NULL DEFAULT (0), "NotificationSchemeID" varchar, CONSTRAINT "FK_1b950c1745b637b1806407e18a3" FOREIGN KEY ("CategoryID") REFERENCES "TransactionTypeCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_TransactionType"("id", "TransactionTypeCode", "TransactionTypeName", "CategoryID", "CurrentSEQ", "IncrementSEQ", "WorkflowID", "WorkflowCode", "WorkflowName", "TargetEntity", "PayloadSchema", "PaymentBehavior", "AllowAdvanceClearing", "NotificationSchemeID") SELECT "id", "TransactionTypeCode", "TransactionTypeName", "CategoryID", "CurrentSEQ", "IncrementSEQ", "WorkflowID", "WorkflowCode", "WorkflowName", "TargetEntity", "PayloadSchema", "PaymentBehavior", "AllowAdvanceClearing", "NotificationSchemeID" FROM "TransactionType"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "TransactionType"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_TransactionType" RENAME TO "TransactionType"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Status" ("id" varchar PRIMARY KEY NOT NULL, "StatusCode" varchar(255) NOT NULL, "StatusName" varchar(500), "CategoryID" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "FK_a656192de7a1dd2432db5fb0992" FOREIGN KEY ("CategoryID") REFERENCES "StatusCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Status"("id", "StatusCode", "StatusName", "CategoryID", "Active") SELECT "id", "StatusCode", "StatusName", "CategoryID", "Active" FROM "Status"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Status"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Status" RENAME TO "Status"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_WorkflowStatus" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "IsInitial" boolean, "IsFinal" boolean, "PropertiesJSON" text, CONSTRAINT "FK_9deb00f298d8a998d201ec89a1e" FOREIGN KEY ("WorkflowID") REFERENCES "Workflow" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_5581ab374f2b2d6500a18034bbe" FOREIGN KEY ("StatusID") REFERENCES "Status" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_WorkflowStatus"("id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "IsFinal", "PropertiesJSON") SELECT "id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "IsFinal", "PropertiesJSON" FROM "WorkflowStatus"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowStatus"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_WorkflowStatus" RENAME TO "WorkflowStatus"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_e0a283988e7c90777a5fc19813"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Transaction" ("id" varchar PRIMARY KEY NOT NULL, "SEQ" integer, "TransactionSEQ" varchar(255), "ReferenceID" varchar, "TransactionTypeID" varchar, "TransactionTypeCode" varchar(255), "TransactionTypeName" varchar(500), "Title" varchar(500), "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime DEFAULT (datetime('now')), "CreatedBy" varchar(255), "CurrentApproverID" varchar, "AdditionalApprovers" text, "CurrentAssigneeID" varchar, "AssigneeChangedAt" datetime, "ApprovalTreeID" varchar, "CurrentPriority" integer NOT NULL DEFAULT (0), "ApprovalTreeVersion" integer, "ApprovalType" varchar(20), "ApprovalResult" varchar(20), "CostApprovalTreeID" varchar, "CompanyID" varchar, CONSTRAINT "FK_f427f4672978abe743e66ece3dc" FOREIGN KEY ("TransactionTypeID") REFERENCES "TransactionType" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Transaction"("id", "SEQ", "TransactionSEQ", "ReferenceID", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedAt", "UpdatedAt", "CreatedBy", "CurrentApproverID", "AdditionalApprovers", "CurrentAssigneeID", "AssigneeChangedAt", "ApprovalTreeID", "CurrentPriority", "ApprovalTreeVersion", "ApprovalType", "ApprovalResult", "CostApprovalTreeID", "CompanyID") SELECT "id", "SEQ", "TransactionSEQ", "ReferenceID", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedAt", "UpdatedAt", "CreatedBy", "CurrentApproverID", "AdditionalApprovers", "CurrentAssigneeID", "AssigneeChangedAt", "ApprovalTreeID", "CurrentPriority", "ApprovalTreeVersion", "ApprovalType", "ApprovalResult", "CostApprovalTreeID", "CompanyID" FROM "Transaction"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Transaction"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Transaction" RENAME TO "Transaction"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "IDX_e0a283988e7c90777a5fc19813" ON "Transaction" ("TransactionSEQ") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_BudgetChangeDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetChangeID" varchar NOT NULL, "ExpenseID" varchar NOT NULL, "Calculation" varchar(10) NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_d7374d8178bc718386fd0d22bcb" FOREIGN KEY ("BudgetChangeID") REFERENCES "BudgetChange" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_BudgetChangeDetail"("id", "BudgetChangeID", "ExpenseID", "Calculation", "Amount", "CreatedAt", "UpdatedAt") SELECT "id", "BudgetChangeID", "ExpenseID", "Calculation", "Amount", "CreatedAt", "UpdatedAt" FROM "BudgetChangeDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetChangeDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_BudgetChangeDetail" RENAME TO "BudgetChangeDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_TransactionLink" ("id" varchar PRIMARY KEY NOT NULL, "SourceID" varchar, "SourceReferenceID" varchar, "SourceTypeID" varchar, "SourceTransactionSEQ" varchar(255), "DestinationID" varchar, "DestinationReferenceID" varchar, "DestinationTypeID" varchar, "DestinationTransactionSEQ" varchar(255), CONSTRAINT "FK_bc484d9ab5271ffc3dc9896e8b9" FOREIGN KEY ("SourceID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_98b22167ff1b0dc2a37b7bc6665" FOREIGN KEY ("DestinationID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_TransactionLink"("id", "SourceID", "SourceReferenceID", "SourceTypeID", "SourceTransactionSEQ", "DestinationID", "DestinationReferenceID", "DestinationTypeID", "DestinationTransactionSEQ") SELECT "id", "SourceID", "SourceReferenceID", "SourceTypeID", "SourceTransactionSEQ", "DestinationID", "DestinationReferenceID", "DestinationTypeID", "DestinationTransactionSEQ" FROM "TransactionLink"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "TransactionLink"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_TransactionLink" RENAME TO "TransactionLink"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_WorkflowStatusTransition" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "ScreenCode" varchar(255), "PropertiesJSON" text, CONSTRAINT "FK_33282f26a678295bcee176fe96a" FOREIGN KEY ("WorkflowID") REFERENCES "Workflow" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_3e816d4e8d9982d2035ed3e7824" FOREIGN KEY ("FromStatusID") REFERENCES "WorkflowStatus" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_894afa5b746003357b812200d2a" FOREIGN KEY ("ToStatusID") REFERENCES "WorkflowStatus" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_WorkflowStatusTransition"("id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON") SELECT "id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON" FROM "WorkflowStatusTransition"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowStatusTransition"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_WorkflowStatusTransition" RENAME TO "WorkflowStatusTransition"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_WorkflowHistory" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar, "TransitionID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "FromStatusName" varchar(500), "ToStatusName" varchar(500), "Comment" varchar(2000), "CreatedBy" varchar(255), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_0e21f75f0eb6400a44de24d01d8" FOREIGN KEY ("TransactionID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_WorkflowHistory"("id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy", "CreatedAt") SELECT "id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy", "CreatedAt" FROM "WorkflowHistory"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowHistory"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_WorkflowHistory" RENAME TO "WorkflowHistory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_RequestDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "RequestID" varchar NOT NULL, "SEQ" integer, "Description" varchar(500), "ProductID" varchar, "ExpenseID" varchar, "UnitID" varchar, "Price" numeric(18,2) NOT NULL DEFAULT (0), "Quantity" numeric(10,2) NOT NULL DEFAULT (0), "Amount" numeric(18,2) NOT NULL DEFAULT (0), "QuantityRemaining" numeric(10,2) NOT NULL DEFAULT (0), CONSTRAINT "FK_69cfb431d8c150a6c0da67b0a4c" FOREIGN KEY ("RequestID") REFERENCES "Request" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_9e639d015694feee037798ff273" FOREIGN KEY ("ProductID") REFERENCES "Product" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_877a3d7adf17f428958bef82911" FOREIGN KEY ("ExpenseID") REFERENCES "Expense" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_e7c28e2c5bffb6fac4319ba6298" FOREIGN KEY ("UnitID") REFERENCES "Unit" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_RequestDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "RequestID", "SEQ", "Description", "ProductID", "ExpenseID", "UnitID", "Price", "Quantity", "Amount", "QuantityRemaining") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "RequestID", "SEQ", "Description", "ProductID", "ExpenseID", "UnitID", "Price", "Quantity", "Amount", "QuantityRemaining" FROM "RequestDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "RequestDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_RequestDetail" RENAME TO "RequestDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_32b9dca1a8a070663eec9ea830"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_9ddb5ce70c7386936797cf0aa0"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_2abb737997ecea2065f187245d"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ad671a9cc2b3ed1dfeec637404"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_17fbedeb631e7aa935d0d81b79"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ccb3d936f436712adcd7494da9"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_4e237886e4d0367439698a8fac"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Request" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "Title" varchar(255) NOT NULL, "RequesterID" varchar, "DepartmentID" varchar, "BudgetPeriodID" varchar, "ApprovalTreeID" varchar, "BuyerID" varchar, "TemplateID" varchar, "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountPaid" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountRemaining" numeric(18,2) NOT NULL DEFAULT (0), "CompanyID" varchar, CONSTRAINT "FK_32b9dca1a8a070663eec9ea830e" FOREIGN KEY ("TransactionNodeID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_2abb737997ecea2065f187245df" FOREIGN KEY ("DepartmentID") REFERENCES "Department" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_ad671a9cc2b3ed1dfeec6374046" FOREIGN KEY ("BudgetPeriodID") REFERENCES "BudgetPeriod" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_17fbedeb631e7aa935d0d81b79c" FOREIGN KEY ("ApprovalTreeID") REFERENCES "ApprovalTree" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Request"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "Title", "RequesterID", "DepartmentID", "BudgetPeriodID", "ApprovalTreeID", "BuyerID", "TemplateID", "TotalAmount", "TotalAmountPaid", "TotalAmountRemaining", "CompanyID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "Title", "RequesterID", "DepartmentID", "BudgetPeriodID", "ApprovalTreeID", "BuyerID", "TemplateID", "TotalAmount", "TotalAmountPaid", "TotalAmountRemaining", "CompanyID" FROM "Request"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Request"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Request" RENAME TO "Request"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_32b9dca1a8a070663eec9ea830" ON "Request" ("TransactionNodeID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_9ddb5ce70c7386936797cf0aa0" ON "Request" ("RequesterID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_2abb737997ecea2065f187245d" ON "Request" ("DepartmentID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ad671a9cc2b3ed1dfeec637404" ON "Request" ("BudgetPeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_17fbedeb631e7aa935d0d81b79" ON "Request" ("ApprovalTreeID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ccb3d936f436712adcd7494da9" ON "Request" ("BuyerID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_4e237886e4d0367439698a8fac" ON "Request" ("TemplateID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_RequestTemplateDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateID" varchar NOT NULL, "ProductID" varchar, "ExpenseID" varchar, "DefaultPrice" numeric(18,2) DEFAULT (0), "DefaultQuantity" numeric(10,2) DEFAULT (0), CONSTRAINT "FK_d24243418f92550baa2238fbc27" FOREIGN KEY ("TemplateID") REFERENCES "RequestTemplate" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_7e129fe7c618d89063ab2c99100" FOREIGN KEY ("ProductID") REFERENCES "Product" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_35811f813ef2ea18a62261acd61" FOREIGN KEY ("ExpenseID") REFERENCES "Expense" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_RequestTemplateDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateID", "ProductID", "ExpenseID", "DefaultPrice", "DefaultQuantity") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateID", "ProductID", "ExpenseID", "DefaultPrice", "DefaultQuantity" FROM "RequestTemplateDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "RequestTemplateDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_RequestTemplateDetail" RENAME TO "RequestTemplateDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_RequestTemplate" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateCode" varchar(255) NOT NULL, "TemplateName" varchar(500), "BudgetPeriodID" varchar, "ApprovalTreeID" varchar, CONSTRAINT "FK_bdac48880acbebbd2e47bce5a02" FOREIGN KEY ("BudgetPeriodID") REFERENCES "BudgetPeriod" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_f7d577770c089e400e8f438aa7b" FOREIGN KEY ("ApprovalTreeID") REFERENCES "ApprovalTree" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_RequestTemplate"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateCode", "TemplateName", "BudgetPeriodID", "ApprovalTreeID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateCode", "TemplateName", "BudgetPeriodID", "ApprovalTreeID" FROM "RequestTemplate"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "RequestTemplate"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_RequestTemplate" RENAME TO "RequestTemplate"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Advance" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "BudgetPeriodID" varchar, "Title" varchar(255) NOT NULL, "Description" varchar(1000), "AdvanceAmount" numeric(18,2) NOT NULL DEFAULT (0), "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "RemainingClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedClearingDate" date, "RequesterID" varchar, CONSTRAINT "FK_e9eefc778e9c6bdadce1d146f1e" FOREIGN KEY ("TransactionNodeID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_47abeda5b8fe20c685844d7cfe4" FOREIGN KEY ("BudgetPeriodID") REFERENCES "BudgetPeriod" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Advance"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "BudgetPeriodID", "Title", "Description", "AdvanceAmount", "ClearingAmount", "RemainingClearingAmount", "ExpectedClearingDate", "RequesterID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "BudgetPeriodID", "Title", "Description", "AdvanceAmount", "ClearingAmount", "RemainingClearingAmount", "ExpectedClearingDate", "RequesterID" FROM "Advance"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Advance"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Advance" RENAME TO "Advance"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_PaymentDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "ExpenseID" varchar, "Description" varchar(500), "EmployeeAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantAmount" numeric(18,2) NOT NULL DEFAULT (0), CONSTRAINT "FK_f0e4649186f5081d1185f8740a8" FOREIGN KEY ("PaymentID") REFERENCES "Payment" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_b30fa614afcdf36f013eef95a58" FOREIGN KEY ("ExpenseID") REFERENCES "Expense" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_PaymentDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "ExpenseID", "Description", "EmployeeAmount", "AccountantAmount") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "ExpenseID", "Description", "EmployeeAmount", "AccountantAmount" FROM "PaymentDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "PaymentDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_PaymentDetail" RENAME TO "PaymentDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_Payment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "RequesterID" varchar, "RequestID" varchar, "BudgetPeriodID" varchar, "PaymentProfileID" varchar, "PaymentType" varchar(50) NOT NULL DEFAULT ('DIRECT_EXPENSE'), "Title" varchar(255) NOT NULL, "AdvanceClearingTransaction" boolean NOT NULL DEFAULT (0), "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantTotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalReservedConsumed" numeric(18,2) NOT NULL DEFAULT (0), "TotalAvailableConsumed" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedPaymentDate" date, CONSTRAINT "FK_82574402bf37cbc943f6e97ac3f" FOREIGN KEY ("TransactionNodeID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_bb5bba054115f4f242386819f98" FOREIGN KEY ("RequestID") REFERENCES "Request" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_329baa0f8653438c6c05c009f87" FOREIGN KEY ("BudgetPeriodID") REFERENCES "BudgetPeriod" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_29a692b7bc727c2d4bd199e7b47" FOREIGN KEY ("PaymentProfileID") REFERENCES "PaymentProfile" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_Payment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "RequesterID", "RequestID", "BudgetPeriodID", "PaymentProfileID", "PaymentType", "Title", "AdvanceClearingTransaction", "TotalAmount", "AccountantTotalAmount", "TotalReservedConsumed", "TotalAvailableConsumed", "ExpectedPaymentDate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "RequesterID", "RequestID", "BudgetPeriodID", "PaymentProfileID", "PaymentType", "Title", "AdvanceClearingTransaction", "TotalAmount", "AccountantTotalAmount", "TotalReservedConsumed", "TotalAvailableConsumed", "ExpectedPaymentDate" FROM "Payment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Payment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_Payment" RENAME TO "Payment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_PaymentRequest" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "RequestID" varchar, "AmountFromReserved" numeric(18,2) NOT NULL DEFAULT (0), "AmountFromAvailable" numeric(18,2) NOT NULL DEFAULT (0), CONSTRAINT "FK_492984f664919f0848d10d4b731" FOREIGN KEY ("PaymentID") REFERENCES "Payment" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_8c93f780648f46de938d25a7255" FOREIGN KEY ("RequestID") REFERENCES "Request" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_PaymentRequest"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "RequestID", "AmountFromReserved", "AmountFromAvailable") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "RequestID", "AmountFromReserved", "AmountFromAvailable" FROM "PaymentRequest"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "PaymentRequest"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_PaymentRequest" RENAME TO "PaymentRequest"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_AdvancePayment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "AdvanceID" varchar NOT NULL, "PaymentID" varchar NOT NULL, "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "CurrentRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0), "NewRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0), CONSTRAINT "FK_7f08b69fbab92edecc97821fb6d" FOREIGN KEY ("AdvanceID") REFERENCES "Advance" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_0208a74e5d4c5dc7b0c4f71f169" FOREIGN KEY ("PaymentID") REFERENCES "Payment" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_AdvancePayment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "AdvanceID", "PaymentID", "ClearingAmount", "CurrentRemainingAmount", "NewRemainingAmount") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "AdvanceID", "PaymentID", "ClearingAmount", "CurrentRemainingAmount", "NewRemainingAmount" FROM "AdvancePayment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "AdvancePayment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_AdvancePayment" RENAME TO "AdvancePayment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_AdvanceRefund" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AdvanceID" varchar NOT NULL, "Title" varchar(255) NOT NULL, "Amount" numeric(18,2) NOT NULL DEFAULT (0), "RefundDate" datetime, "Method" varchar(50), "Reason" varchar(500), "CreatedByID" varchar, "RequesterID" varchar, CONSTRAINT "FK_05cc4fd9204fb478a4fe21e2040" FOREIGN KEY ("TransactionNodeID") REFERENCES "Transaction" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_77be6ee2724ce4427b845235720" FOREIGN KEY ("AdvanceID") REFERENCES "Advance" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_AdvanceRefund"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AdvanceID", "Title", "Amount", "RefundDate", "Method", "Reason", "CreatedByID", "RequesterID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AdvanceID", "Title", "Amount", "RefundDate", "Method", "Reason", "CreatedByID", "RequesterID" FROM "AdvanceRefund"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "AdvanceRefund"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_AdvanceRefund" RENAME TO "AdvanceRefund"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_AccountingCategoryApprover" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ExpenseCategoryID" varchar NOT NULL, "AccountantUserID" varchar NOT NULL, CONSTRAINT "FK_d0aef605a3747ec78b8b0393578" FOREIGN KEY ("ExpenseCategoryID") REFERENCES "ExpenseCategory" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_ce86a0a48c779bf2f187dab9619" FOREIGN KEY ("AccountantUserID") REFERENCES "User" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_AccountingCategoryApprover"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ExpenseCategoryID", "AccountantUserID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ExpenseCategoryID", "AccountantUserID" FROM "AccountingCategoryApprover"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "AccountingCategoryApprover"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_AccountingCategoryApprover" RENAME TO "AccountingCategoryApprover"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "temporary_NotificationRule" ("id" varchar PRIMARY KEY NOT NULL, "SchemeID" varchar NOT NULL, "EventCode" varchar(100) NOT NULL, "RecipientType" varchar(50) NOT NULL, "RecipientValue" varchar(255), "Channel" varchar(20) NOT NULL, "TemplateCode" varchar(100) NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_7c615de2ad6a1b8773332ae7e38" FOREIGN KEY ("SchemeID") REFERENCES "NotificationScheme" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "temporary_NotificationRule"("id", "SchemeID", "EventCode", "RecipientType", "RecipientValue", "Channel", "TemplateCode", "CreatedAt", "UpdatedAt") SELECT "id", "SchemeID", "EventCode", "RecipientType", "RecipientValue", "Channel", "TemplateCode", "CreatedAt", "UpdatedAt" FROM "NotificationRule"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "NotificationRule"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "temporary_NotificationRule" RENAME TO "NotificationRule"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "NotificationRule" RENAME TO "temporary_NotificationRule"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "NotificationRule" ("id" varchar PRIMARY KEY NOT NULL, "SchemeID" varchar NOT NULL, "EventCode" varchar(100) NOT NULL, "RecipientType" varchar(50) NOT NULL, "RecipientValue" varchar(255), "Channel" varchar(20) NOT NULL, "TemplateCode" varchar(100) NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "NotificationRule"("id", "SchemeID", "EventCode", "RecipientType", "RecipientValue", "Channel", "TemplateCode", "CreatedAt", "UpdatedAt") SELECT "id", "SchemeID", "EventCode", "RecipientType", "RecipientValue", "Channel", "TemplateCode", "CreatedAt", "UpdatedAt" FROM "temporary_NotificationRule"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_NotificationRule"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "AccountingCategoryApprover" RENAME TO "temporary_AccountingCategoryApprover"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AccountingCategoryApprover" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ExpenseCategoryID" varchar NOT NULL, "AccountantUserID" varchar NOT NULL)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "AccountingCategoryApprover"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ExpenseCategoryID", "AccountantUserID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ExpenseCategoryID", "AccountantUserID" FROM "temporary_AccountingCategoryApprover"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_AccountingCategoryApprover"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "AdvanceRefund" RENAME TO "temporary_AdvanceRefund"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AdvanceRefund" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AdvanceID" varchar NOT NULL, "Title" varchar(255) NOT NULL, "Amount" numeric(18,2) NOT NULL DEFAULT (0), "RefundDate" datetime, "Method" varchar(50), "Reason" varchar(500), "CreatedByID" varchar, "RequesterID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "AdvanceRefund"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AdvanceID", "Title", "Amount", "RefundDate", "Method", "Reason", "CreatedByID", "RequesterID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AdvanceID", "Title", "Amount", "RefundDate", "Method", "Reason", "CreatedByID", "RequesterID" FROM "temporary_AdvanceRefund"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_AdvanceRefund"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "AdvancePayment" RENAME TO "temporary_AdvancePayment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "AdvancePayment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "AdvanceID" varchar NOT NULL, "PaymentID" varchar NOT NULL, "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "CurrentRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0), "NewRemainingAmount" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "AdvancePayment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "AdvanceID", "PaymentID", "ClearingAmount", "CurrentRemainingAmount", "NewRemainingAmount") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "AdvanceID", "PaymentID", "ClearingAmount", "CurrentRemainingAmount", "NewRemainingAmount" FROM "temporary_AdvancePayment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_AdvancePayment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "PaymentRequest" RENAME TO "temporary_PaymentRequest"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "PaymentRequest" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "RequestID" varchar, "AmountFromReserved" numeric(18,2) NOT NULL DEFAULT (0), "AmountFromAvailable" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "PaymentRequest"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "RequestID", "AmountFromReserved", "AmountFromAvailable") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "RequestID", "AmountFromReserved", "AmountFromAvailable" FROM "temporary_PaymentRequest"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_PaymentRequest"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Payment" RENAME TO "temporary_Payment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Payment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "RequesterID" varchar, "RequestID" varchar, "BudgetPeriodID" varchar, "PaymentProfileID" varchar, "PaymentType" varchar(50) NOT NULL DEFAULT ('DIRECT_EXPENSE'), "Title" varchar(255) NOT NULL, "AdvanceClearingTransaction" boolean NOT NULL DEFAULT (0), "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantTotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalReservedConsumed" numeric(18,2) NOT NULL DEFAULT (0), "TotalAvailableConsumed" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedPaymentDate" date)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Payment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "RequesterID", "RequestID", "BudgetPeriodID", "PaymentProfileID", "PaymentType", "Title", "AdvanceClearingTransaction", "TotalAmount", "AccountantTotalAmount", "TotalReservedConsumed", "TotalAvailableConsumed", "ExpectedPaymentDate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "RequesterID", "RequestID", "BudgetPeriodID", "PaymentProfileID", "PaymentType", "Title", "AdvanceClearingTransaction", "TotalAmount", "AccountantTotalAmount", "TotalReservedConsumed", "TotalAvailableConsumed", "ExpectedPaymentDate" FROM "temporary_Payment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Payment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "PaymentDetail" RENAME TO "temporary_PaymentDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "PaymentDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "PaymentID" varchar NOT NULL, "ExpenseID" varchar, "Description" varchar(500), "EmployeeAmount" numeric(18,2) NOT NULL DEFAULT (0), "AccountantAmount" numeric(18,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "PaymentDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "ExpenseID", "Description", "EmployeeAmount", "AccountantAmount") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "PaymentID", "ExpenseID", "Description", "EmployeeAmount", "AccountantAmount" FROM "temporary_PaymentDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_PaymentDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Advance" RENAME TO "temporary_Advance"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Advance" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "AccountantID" varchar, "BudgetPeriodID" varchar, "Title" varchar(255) NOT NULL, "Description" varchar(1000), "AdvanceAmount" numeric(18,2) NOT NULL DEFAULT (0), "ClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "RemainingClearingAmount" numeric(18,2) NOT NULL DEFAULT (0), "ExpectedClearingDate" date, "RequesterID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Advance"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "BudgetPeriodID", "Title", "Description", "AdvanceAmount", "ClearingAmount", "RemainingClearingAmount", "ExpectedClearingDate", "RequesterID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "AccountantID", "BudgetPeriodID", "Title", "Description", "AdvanceAmount", "ClearingAmount", "RemainingClearingAmount", "ExpectedClearingDate", "RequesterID" FROM "temporary_Advance"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Advance"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "RequestTemplate" RENAME TO "temporary_RequestTemplate"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestTemplate" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateCode" varchar(255) NOT NULL, "TemplateName" varchar(500), "BudgetPeriodID" varchar, "ApprovalTreeID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "RequestTemplate"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateCode", "TemplateName", "BudgetPeriodID", "ApprovalTreeID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateCode", "TemplateName", "BudgetPeriodID", "ApprovalTreeID" FROM "temporary_RequestTemplate"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_RequestTemplate"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "RequestTemplateDetail" RENAME TO "temporary_RequestTemplateDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestTemplateDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TemplateID" varchar NOT NULL, "ProductID" varchar, "ExpenseID" varchar, "DefaultPrice" numeric(18,2) DEFAULT (0), "DefaultQuantity" numeric(10,2) DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "RequestTemplateDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateID", "ProductID", "ExpenseID", "DefaultPrice", "DefaultQuantity") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TemplateID", "ProductID", "ExpenseID", "DefaultPrice", "DefaultQuantity" FROM "temporary_RequestTemplateDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_RequestTemplateDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_4e237886e4d0367439698a8fac"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ccb3d936f436712adcd7494da9"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_17fbedeb631e7aa935d0d81b79"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ad671a9cc2b3ed1dfeec637404"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_2abb737997ecea2065f187245d"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_9ddb5ce70c7386936797cf0aa0"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_32b9dca1a8a070663eec9ea830"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Request" RENAME TO "temporary_Request"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Request" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "TransactionNodeID" varchar, "Title" varchar(255) NOT NULL, "RequesterID" varchar, "DepartmentID" varchar, "BudgetPeriodID" varchar, "ApprovalTreeID" varchar, "BuyerID" varchar, "TemplateID" varchar, "TotalAmount" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountPaid" numeric(18,2) NOT NULL DEFAULT (0), "TotalAmountRemaining" numeric(18,2) NOT NULL DEFAULT (0), "CompanyID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Request"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "Title", "RequesterID", "DepartmentID", "BudgetPeriodID", "ApprovalTreeID", "BuyerID", "TemplateID", "TotalAmount", "TotalAmountPaid", "TotalAmountRemaining", "CompanyID") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "TransactionNodeID", "Title", "RequesterID", "DepartmentID", "BudgetPeriodID", "ApprovalTreeID", "BuyerID", "TemplateID", "TotalAmount", "TotalAmountPaid", "TotalAmountRemaining", "CompanyID" FROM "temporary_Request"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Request"`);
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_4e237886e4d0367439698a8fac" ON "Request" ("TemplateID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ccb3d936f436712adcd7494da9" ON "Request" ("BuyerID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_17fbedeb631e7aa935d0d81b79" ON "Request" ("ApprovalTreeID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_ad671a9cc2b3ed1dfeec637404" ON "Request" ("BudgetPeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_2abb737997ecea2065f187245d" ON "Request" ("DepartmentID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_9ddb5ce70c7386936797cf0aa0" ON "Request" ("RequesterID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_32b9dca1a8a070663eec9ea830" ON "Request" ("TransactionNodeID") `,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "RequestDetail" RENAME TO "temporary_RequestDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "RequestDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "RequestID" varchar NOT NULL, "SEQ" integer, "Description" varchar(500), "ProductID" varchar, "ExpenseID" varchar, "UnitID" varchar, "Price" numeric(18,2) NOT NULL DEFAULT (0), "Quantity" numeric(10,2) NOT NULL DEFAULT (0), "Amount" numeric(18,2) NOT NULL DEFAULT (0), "QuantityRemaining" numeric(10,2) NOT NULL DEFAULT (0))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "RequestDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "RequestID", "SEQ", "Description", "ProductID", "ExpenseID", "UnitID", "Price", "Quantity", "Amount", "QuantityRemaining") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "RequestID", "SEQ", "Description", "ProductID", "ExpenseID", "UnitID", "Price", "Quantity", "Amount", "QuantityRemaining" FROM "temporary_RequestDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_RequestDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "WorkflowHistory" RENAME TO "temporary_WorkflowHistory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowHistory" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar, "TransitionID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "FromStatusName" varchar(500), "ToStatusName" varchar(500), "Comment" varchar(2000), "CreatedBy" varchar(255), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "WorkflowHistory"("id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy", "CreatedAt") SELECT "id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy", "CreatedAt" FROM "temporary_WorkflowHistory"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_WorkflowHistory"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "WorkflowStatusTransition" RENAME TO "temporary_WorkflowStatusTransition"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowStatusTransition" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "FromStatusID" varchar, "ToStatusID" varchar, "TransitionName" varchar(500), "ScreenCode" varchar(255), "PropertiesJSON" text)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "WorkflowStatusTransition"("id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON") SELECT "id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON" FROM "temporary_WorkflowStatusTransition"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_WorkflowStatusTransition"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "TransactionLink" RENAME TO "temporary_TransactionLink"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionLink" ("id" varchar PRIMARY KEY NOT NULL, "SourceID" varchar, "SourceReferenceID" varchar, "SourceTypeID" varchar, "SourceTransactionSEQ" varchar(255), "DestinationID" varchar, "DestinationReferenceID" varchar, "DestinationTypeID" varchar, "DestinationTransactionSEQ" varchar(255))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "TransactionLink"("id", "SourceID", "SourceReferenceID", "SourceTypeID", "SourceTransactionSEQ", "DestinationID", "DestinationReferenceID", "DestinationTypeID", "DestinationTransactionSEQ") SELECT "id", "SourceID", "SourceReferenceID", "SourceTypeID", "SourceTransactionSEQ", "DestinationID", "DestinationReferenceID", "DestinationTypeID", "DestinationTransactionSEQ" FROM "temporary_TransactionLink"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_TransactionLink"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "BudgetChangeDetail" RENAME TO "temporary_BudgetChangeDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetChangeDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetChangeID" varchar NOT NULL, "ExpenseID" varchar NOT NULL, "Calculation" varchar(10) NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "BudgetChangeDetail"("id", "BudgetChangeID", "ExpenseID", "Calculation", "Amount", "CreatedAt", "UpdatedAt") SELECT "id", "BudgetChangeID", "ExpenseID", "Calculation", "Amount", "CreatedAt", "UpdatedAt" FROM "temporary_BudgetChangeDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_BudgetChangeDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_e0a283988e7c90777a5fc19813"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Transaction" RENAME TO "temporary_Transaction"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Transaction" ("id" varchar PRIMARY KEY NOT NULL, "SEQ" integer, "TransactionSEQ" varchar(255), "ReferenceID" varchar, "TransactionTypeID" varchar, "TransactionTypeCode" varchar(255), "TransactionTypeName" varchar(500), "Title" varchar(500), "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime DEFAULT (datetime('now')), "CreatedBy" varchar(255), "CurrentApproverID" varchar, "AdditionalApprovers" text, "CurrentAssigneeID" varchar, "AssigneeChangedAt" datetime, "ApprovalTreeID" varchar, "CurrentPriority" integer NOT NULL DEFAULT (0), "ApprovalTreeVersion" integer, "ApprovalType" varchar(20), "ApprovalResult" varchar(20), "CostApprovalTreeID" varchar, "CompanyID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Transaction"("id", "SEQ", "TransactionSEQ", "ReferenceID", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedAt", "UpdatedAt", "CreatedBy", "CurrentApproverID", "AdditionalApprovers", "CurrentAssigneeID", "AssigneeChangedAt", "ApprovalTreeID", "CurrentPriority", "ApprovalTreeVersion", "ApprovalType", "ApprovalResult", "CostApprovalTreeID", "CompanyID") SELECT "id", "SEQ", "TransactionSEQ", "ReferenceID", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedAt", "UpdatedAt", "CreatedBy", "CurrentApproverID", "AdditionalApprovers", "CurrentAssigneeID", "AssigneeChangedAt", "ApprovalTreeID", "CurrentPriority", "ApprovalTreeVersion", "ApprovalType", "ApprovalResult", "CostApprovalTreeID", "CompanyID" FROM "temporary_Transaction"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Transaction"`);
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "IDX_e0a283988e7c90777a5fc19813" ON "Transaction" ("TransactionSEQ") `,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "WorkflowStatus" RENAME TO "temporary_WorkflowStatus"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "WorkflowStatus" ("id" varchar PRIMARY KEY NOT NULL, "WorkflowID" varchar, "StatusID" varchar, "StatusCode" varchar(255), "StatusName" varchar(500), "IsInitial" boolean, "IsFinal" boolean, "PropertiesJSON" text)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "WorkflowStatus"("id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "IsFinal", "PropertiesJSON") SELECT "id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "IsFinal", "PropertiesJSON" FROM "temporary_WorkflowStatus"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_WorkflowStatus"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Status" RENAME TO "temporary_Status"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Status" ("id" varchar PRIMARY KEY NOT NULL, "StatusCode" varchar(255) NOT NULL, "StatusName" varchar(500), "CategoryID" varchar, "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Status"("id", "StatusCode", "StatusName", "CategoryID", "Active") SELECT "id", "StatusCode", "StatusName", "CategoryID", "Active" FROM "temporary_Status"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Status"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "TransactionType" RENAME TO "temporary_TransactionType"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionType" ("id" varchar PRIMARY KEY NOT NULL, "TransactionTypeCode" varchar(255) NOT NULL, "TransactionTypeName" varchar(500), "CategoryID" varchar, "CurrentSEQ" integer NOT NULL DEFAULT (0), "IncrementSEQ" integer NOT NULL DEFAULT (1), "WorkflowID" varchar, "WorkflowCode" varchar(255), "WorkflowName" varchar(500), "TargetEntity" varchar(100), "PayloadSchema" text, "PaymentBehavior" varchar(50), "AllowAdvanceClearing" boolean NOT NULL DEFAULT (0), "NotificationSchemeID" varchar)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "TransactionType"("id", "TransactionTypeCode", "TransactionTypeName", "CategoryID", "CurrentSEQ", "IncrementSEQ", "WorkflowID", "WorkflowCode", "WorkflowName", "TargetEntity", "PayloadSchema", "PaymentBehavior", "AllowAdvanceClearing", "NotificationSchemeID") SELECT "id", "TransactionTypeCode", "TransactionTypeName", "CategoryID", "CurrentSEQ", "IncrementSEQ", "WorkflowID", "WorkflowCode", "WorkflowName", "TargetEntity", "PayloadSchema", "PaymentBehavior", "AllowAdvanceClearing", "NotificationSchemeID" FROM "temporary_TransactionType"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_TransactionType"`);
    await runDialectSql(queryRunner, `DROP INDEX "UQ_Transaction_User"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "TransactionWatcher" RENAME TO "temporary_TransactionWatcher"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TransactionWatcher" ("id" varchar PRIMARY KEY NOT NULL, "TransactionID" varchar NOT NULL, "UserID" varchar NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "TransactionWatcher"("id", "TransactionID", "UserID", "CreatedAt") SELECT "id", "TransactionID", "UserID", "CreatedAt" FROM "temporary_TransactionWatcher"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_TransactionWatcher"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE UNIQUE INDEX "UQ_Transaction_User" ON "TransactionWatcher" ("TransactionID", "UserID") `,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "BudgetTransferDetail" RENAME TO "temporary_BudgetTransferDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetTransferDetail" ("id" varchar PRIMARY KEY NOT NULL, "BudgetTransferID" varchar NOT NULL, "SourceExpenseID" varchar NOT NULL, "DestinationExpenseID" varchar NOT NULL, "Amount" decimal(18,3) NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "BudgetTransferDetail"("id", "BudgetTransferID", "SourceExpenseID", "DestinationExpenseID", "Amount", "CreatedAt", "UpdatedAt") SELECT "id", "BudgetTransferID", "SourceExpenseID", "DestinationExpenseID", "Amount", "CreatedAt", "UpdatedAt" FROM "temporary_BudgetTransferDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_BudgetTransferDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_136e2abfb65bf9a468522d8e12"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_dde9718a844b1b9a48cf96ba96"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_f538d1f11c2217e9253cd905bf"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "BudgetPeriod" RENAME TO "temporary_BudgetPeriod"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetPeriod" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetPeriodCode" integer, "BudgetPeriodName" varchar(500), "PeriodID" varchar, "BeginDate" date, "EndDate" date, "BudgetID" varchar NOT NULL, "AllocatedAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdjustmentAmount" decimal(18,3) NOT NULL DEFAULT (0), "ReservedAmount" decimal(18,3) NOT NULL DEFAULT (0), "PayableAmount" decimal(18,3) NOT NULL DEFAULT (0), "AdvancedAmount" decimal(18,3) NOT NULL DEFAULT (0), "CommittedAmount" decimal(18,3) NOT NULL DEFAULT (0), "BudgetManagerID" varchar, "OverBudgetPolicy" varchar(50), "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "BudgetPeriod"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetPeriodCode", "BudgetPeriodName", "PeriodID", "BeginDate", "EndDate", "BudgetID", "AllocatedAmount", "AdjustmentAmount", "ReservedAmount", "PayableAmount", "AdvancedAmount", "CommittedAmount", "BudgetManagerID", "OverBudgetPolicy", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetPeriodCode", "BudgetPeriodName", "PeriodID", "BeginDate", "EndDate", "BudgetID", "AllocatedAmount", "AdjustmentAmount", "ReservedAmount", "PayableAmount", "AdvancedAmount", "CommittedAmount", "BudgetManagerID", "OverBudgetPolicy", "Active" FROM "temporary_BudgetPeriod"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_BudgetPeriod"`);
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_136e2abfb65bf9a468522d8e12" ON "BudgetPeriod" ("BudgetID", "PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_dde9718a844b1b9a48cf96ba96" ON "BudgetPeriod" ("BudgetID") `,
    );
    await runDialectSql(
      queryRunner,
      `CREATE INDEX "IDX_f538d1f11c2217e9253cd905bf" ON "BudgetPeriod" ("PeriodID") `,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "BudgetDepartment" RENAME TO "temporary_BudgetDepartment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "BudgetDepartment" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "BudgetID" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "StartDate" date NOT NULL, "EndDate" date NOT NULL DEFAULT ('2099-12-31'))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "BudgetDepartment"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetID", "DepartmentID", "Active", "StartDate", "EndDate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "BudgetID", "DepartmentID", "Active", "StartDate", "EndDate" FROM "temporary_BudgetDepartment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_BudgetDepartment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "ApprovalDetail" RENAME TO "temporary_ApprovalDetail"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ApprovalDetail" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ApprovalTreeID" varchar NOT NULL, "Priority" integer NOT NULL, "Limit" decimal(18,2) NOT NULL DEFAULT (0), "ApproverType" varchar(20) NOT NULL, "ApproverID" varchar, "PositionID" varchar, "ApproverName" varchar(500), "MaxWaitHours" integer, "Active" boolean NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "ApprovalDetail"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ApprovalTreeID", "Priority", "Limit", "ApproverType", "ApproverID", "PositionID", "ApproverName", "MaxWaitHours", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ApprovalTreeID", "Priority", "Limit", "ApproverType", "ApproverID", "PositionID", "ApproverName", "MaxWaitHours", "Active" FROM "temporary_ApprovalDetail"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_ApprovalDetail"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "ProductUnit" RENAME TO "temporary_ProductUnit"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ProductUnit" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "ProductID" varchar NOT NULL, "UnitID" varchar NOT NULL, "BeginDate" date, "EndDate" date, "ConversionRate" decimal(18,2) NOT NULL DEFAULT (1))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "ProductUnit"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ProductID", "UnitID", "BeginDate", "EndDate", "ConversionRate") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "ProductID", "UnitID", "BeginDate", "EndDate", "ConversionRate" FROM "temporary_ProductUnit"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_ProductUnit"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Product" RENAME TO "temporary_Product"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Product" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar NOT NULL, "ProductCode" varchar NOT NULL, "ProductName" varchar NOT NULL, "DefaultExpenseID" varchar, "DefaultUnitID" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_54cd52fbe400f4aae37c0a26ab3" UNIQUE ("ProductCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Product"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ProductCode", "ProductName", "DefaultExpenseID", "DefaultUnitID", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ProductCode", "ProductName", "DefaultExpenseID", "DefaultUnitID", "Active" FROM "temporary_Product"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Product"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "ProductSubCategory" RENAME TO "temporary_ProductSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ProductSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_d06c8c943c2ab5b3080cb440053" UNIQUE ("SubCategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "ProductSubCategory"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active" FROM "temporary_ProductSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_ProductSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Expense" RENAME TO "temporary_Expense"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Expense" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "SubCategoryID" varchar, "ExpenseCode" varchar NOT NULL, "ExpenseName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_acb6319f9e6e070eac33a385954" UNIQUE ("ExpenseCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Expense"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ExpenseCode", "ExpenseName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "SubCategoryID", "ExpenseCode", "ExpenseName", "Active" FROM "temporary_Expense"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Expense"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "ExpenseSubCategory" RENAME TO "temporary_ExpenseSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "ExpenseSubCategory" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "CategoryID" varchar NOT NULL, "SubCategoryCode" varchar NOT NULL, "SubCategoryName" varchar NOT NULL, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_4f23f3a66acca4a453018b9277a" UNIQUE ("SubCategoryCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "ExpenseSubCategory"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "CategoryID", "SubCategoryCode", "SubCategoryName", "Active" FROM "temporary_ExpenseSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP TABLE "temporary_ExpenseSubCategory"`,
    );
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Employee" RENAME TO "temporary_Employee"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Employee" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "EmployeeCode" varchar NOT NULL, "EmployeeName" varchar NOT NULL, "DepartmentID" varchar NOT NULL, "PositionID" varchar, "Email" varchar, "PhoneNumber" varchar, "Active" boolean NOT NULL DEFAULT (1), CONSTRAINT "UQ_e1e4b80a3a8363784680807f3dc" UNIQUE ("EmployeeCode"))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Employee"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "EmployeeCode", "EmployeeName", "DepartmentID", "PositionID", "Email", "PhoneNumber", "Active") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "EmployeeCode", "EmployeeName", "DepartmentID", "PositionID", "Email", "PhoneNumber", "Active" FROM "temporary_Employee"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Employee"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "Comment" RENAME TO "temporary_Comment"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "Comment" ("id" varchar PRIMARY KEY NOT NULL, "Content" text NOT NULL, "ReferenceModel" varchar(255) NOT NULL, "ReferenceID" varchar NOT NULL, "AuthorID" varchar NOT NULL, "Mentions" text, "IsDeleted" boolean NOT NULL DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "Comment"("id", "Content", "ReferenceModel", "ReferenceID", "AuthorID", "Mentions", "IsDeleted", "CreatedAt") SELECT "id", "Content", "ReferenceModel", "ReferenceID", "AuthorID", "Mentions", "IsDeleted", "CreatedAt" FROM "temporary_Comment"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_Comment"`);
    await runDialectSql(
      queryRunner,
      `ALTER TABLE "TranslationValue" RENAME TO "temporary_TranslationValue"`,
    );
    await runDialectSql(
      queryRunner,
      `CREATE TABLE "TranslationValue" ("id" varchar PRIMARY KEY NOT NULL, "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')), "CreatedBy" varchar, "UpdatedBy" varchar, "DeletedAt" datetime, "keyId" varchar NOT NULL, "languageId" varchar NOT NULL, "value" text NOT NULL)`,
    );
    await runDialectSql(
      queryRunner,
      `INSERT INTO "TranslationValue"("id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "keyId", "languageId", "value") SELECT "id", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "DeletedAt", "keyId", "languageId", "value" FROM "temporary_TranslationValue"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "temporary_TranslationValue"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_e5f98f002754c44e3299381f86"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_96da08038cb1d77d7f38fc3cea"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "EmailDeliveryLog"`);
    await runDialectSql(queryRunner, `DROP TABLE "NotificationTemplate"`);
    await runDialectSql(queryRunner, `DROP TABLE "NotificationScheme"`);
    await runDialectSql(queryRunner, `DROP TABLE "NotificationRule"`);
    await runDialectSql(queryRunner, `DROP TABLE "NotificationEvent"`);
    await runDialectSql(queryRunner, `DROP TABLE "AccountingCategoryApprover"`);
    await runDialectSql(queryRunner, `DROP TABLE "AdvanceRefund"`);
    await runDialectSql(queryRunner, `DROP TABLE "AdvancePayment"`);
    await runDialectSql(queryRunner, `DROP TABLE "PaymentRequest"`);
    await runDialectSql(queryRunner, `DROP TABLE "Payment"`);
    await runDialectSql(queryRunner, `DROP TABLE "PaymentProfile"`);
    await runDialectSql(queryRunner, `DROP TABLE "PaymentDetail"`);
    await runDialectSql(queryRunner, `DROP TABLE "Advance"`);
    await runDialectSql(queryRunner, `DROP TABLE "RequestTemplate"`);
    await runDialectSql(queryRunner, `DROP TABLE "RequestTemplateDetail"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_4e237886e4d0367439698a8fac"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ccb3d936f436712adcd7494da9"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_17fbedeb631e7aa935d0d81b79"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_ad671a9cc2b3ed1dfeec637404"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_2abb737997ecea2065f187245d"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_9ddb5ce70c7386936797cf0aa0"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_32b9dca1a8a070663eec9ea830"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Request"`);
    await runDialectSql(queryRunner, `DROP TABLE "RequestDetail"`);
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowPropertyDictionary"`);
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowScriptRegistry"`);
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowHistory"`);
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowStatusTransition"`);
    await runDialectSql(queryRunner, `DROP TABLE "TransactionAuditLog"`);
    await runDialectSql(queryRunner, `DROP TABLE "TransactionLink"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetChange"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetChangeDetail"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetTransfer"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_e0a283988e7c90777a5fc19813"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "Transaction"`);
    await runDialectSql(queryRunner, `DROP TABLE "WorkflowStatus"`);
    await runDialectSql(queryRunner, `DROP TABLE "Workflow"`);
    await runDialectSql(queryRunner, `DROP TABLE "Status"`);
    await runDialectSql(queryRunner, `DROP TABLE "StatusCategory"`);
    await runDialectSql(queryRunner, `DROP TABLE "TransactionType"`);
    await runDialectSql(queryRunner, `DROP TABLE "TransactionTypeCategory"`);
    await runDialectSql(queryRunner, `DROP INDEX "UQ_Transaction_User"`);
    await runDialectSql(queryRunner, `DROP TABLE "TransactionWatcher"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetTransferDetail"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetApprovalTree"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetOwner"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_397c66c88c03255ebb57f6497c"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "ExpenseTransaction"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_9b99b1d57e61aeaca7ebbb700b"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_abc601712fbaf36c124b07860c"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_b169a7f8082a9b912489abf9c5"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_b3bd4a7ac6ac41f9eb83dc3c88"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetTransaction"`);
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_136e2abfb65bf9a468522d8e12"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_dde9718a844b1b9a48cf96ba96"`,
    );
    await runDialectSql(
      queryRunner,
      `DROP INDEX "IDX_f538d1f11c2217e9253cd905bf"`,
    );
    await runDialectSql(queryRunner, `DROP TABLE "BudgetPeriod"`);
    await runDialectSql(queryRunner, `DROP TABLE "Period"`);
    await runDialectSql(queryRunner, `DROP TABLE "Budget"`);
    await runDialectSql(queryRunner, `DROP TABLE "BudgetDepartment"`);
    await runDialectSql(queryRunner, `DROP TABLE "ApprovalDelegation"`);
    await runDialectSql(queryRunner, `DROP TABLE "ApprovalDetail"`);
    await runDialectSql(queryRunner, `DROP TABLE "ApprovalTree"`);
    await runDialectSql(queryRunner, `DROP TABLE "ProductUnit"`);
    await runDialectSql(queryRunner, `DROP TABLE "Product"`);
    await runDialectSql(queryRunner, `DROP TABLE "Unit"`);
    await runDialectSql(queryRunner, `DROP TABLE "ProductSubCategory"`);
    await runDialectSql(queryRunner, `DROP TABLE "ProductCategory"`);
    await runDialectSql(queryRunner, `DROP TABLE "Expense"`);
    await runDialectSql(queryRunner, `DROP TABLE "ExpenseSubCategory"`);
    await runDialectSql(queryRunner, `DROP TABLE "ExpenseCategory"`);
    await runDialectSql(queryRunner, `DROP TABLE "Employee"`);
    await runDialectSql(queryRunner, `DROP TABLE "ApprovalPosition"`);
    await runDialectSql(queryRunner, `DROP TABLE "Department"`);
    await runDialectSql(queryRunner, `DROP TABLE "JobSchedule"`);
    await runDialectSql(queryRunner, `DROP TABLE "AuditLog"`);
    await runDialectSql(queryRunner, `DROP TABLE "Notification"`);
    await runDialectSql(queryRunner, `DROP TABLE "Comment"`);
    await runDialectSql(queryRunner, `DROP TABLE "Attachment"`);
    await runDialectSql(queryRunner, `DROP TABLE "IdempotencyKey"`);
    await runDialectSql(queryRunner, `DROP TABLE "TranslationValue"`);
    await runDialectSql(queryRunner, `DROP TABLE "TranslationKey"`);
    await runDialectSql(queryRunner, `DROP TABLE "Language"`);
    await runDialectSql(queryRunner, `DROP TABLE "SystemConfig"`);
    await runDialectSql(queryRunner, `DROP TABLE "AppMenu"`);
    await runDialectSql(queryRunner, `DROP TABLE "ModelAccess"`);
    await runDialectSql(queryRunner, `DROP TABLE "UserRole"`);
    await runDialectSql(queryRunner, `DROP TABLE "Role"`);
    await runDialectSql(queryRunner, `DROP TABLE "User"`);
  }
}
