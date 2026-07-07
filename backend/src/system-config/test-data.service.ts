import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class TestDataService {
  constructor(private readonly dataSource: DataSource) {}

  async clearTestData(): Promise<{ message: string }> {
    const tables = [
      'AdvancePayment',
      'AdvanceDetail',
      'Advance',
      'PaymentDetail',
      'Payment',
      'RequestDetail',
      'Request',
      'BudgetTransaction',
      'BudgetChangeDetail',
      'BudgetChange',
      'BudgetTransferDetail',
      'BudgetTransfer',
      'BudgetOwner',
      'BudgetDepartment',
      'BudgetApprovalTree',
      'BudgetPeriod',
      'Budget',
      'Period',
      'WorkflowHistory',
      'WorkflowScriptRegistry',
      'WorkflowStatusTransition',
      'WorkflowStatus',
      'Workflow',
      'TransactionLink',
      'Transaction',
      'TransactionType',
      'TransactionTypeCategory',
      'Employee',
      'Department',
      'ApprovalDelegation',
      'ApprovalTree',
      'ApprovalPosition',
      'ProductUnit',
      'Product',
      'ProductSubCategory',
      'ProductCategory',
      'Expense',
      'ExpenseSubCategory',
      'ExpenseCategory',
      'Unit',
      'Status',
    ];

    const isSqlite = this.dataSource.options.type === 'better-sqlite3';
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      if (isSqlite) {
        await queryRunner.query('PRAGMA foreign_keys = OFF;');
      } else {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" DISABLE TRIGGER ALL;`,
            );
          } catch (e) {}
        }
      }

      for (const table of tables) {
        try {
          if (isSqlite) {
            await queryRunner.query(`DELETE FROM "${table}";`);
            try {
              await queryRunner.query(
                `DELETE FROM sqlite_sequence WHERE name='${table}';`,
              );
            } catch (e) {}
          } else {
            await queryRunner.query(`DELETE FROM "${table}";`);
            try {
              await queryRunner.query(
                `DBCC CHECKIDENT ('${table}', RESEED, 0);`,
              );
            } catch (e) {}
          }
        } catch (err) {
          console.warn(`Failed to clear table ${table}:`, err.message);
        }
      }

      if (isSqlite) {
        await queryRunner.query('PRAGMA foreign_keys = ON;');
      } else {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" ENABLE TRIGGER ALL;`,
            );
          } catch (e) {}
        }
      }

      return { message: 'Đã xóa sạch toàn bộ dữ liệu phát sinh thành công!' };
    } finally {
      await queryRunner.release();
    }
  }

  async importTestData(): Promise<{ message: string }> {
    await this.clearTestData();

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Phòng ban mới phong phú
      const deptIdIT = 'd0000000-0000-0000-0000-000000000001';
      const deptIdACC = 'd0000000-0000-0000-0000-000000000002';
      const deptIdHR = 'd0000000-0000-0000-0000-000000000003';
      const deptIdSALES = 'd0000000-0000-0000-0000-000000000004';
      const deptIdMKT = 'd0000000-0000-0000-0000-000000000005';
      const deptIdBOD = 'd0000000-0000-0000-0000-000000000006';

      await queryRunner.query(`
        INSERT INTO "Department" ("id", "DepartmentCode", "DepartmentName", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${deptIdIT}', 'DEPT_IT', 'Phòng Công nghệ Thông tin', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${deptIdACC}', 'DEPT_ACC', 'Phòng Kế toán Tài vụ', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${deptIdHR}', 'DEPT_HR', 'Phòng Nhân sự & Hành chính', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${deptIdSALES}', 'DEPT_SALES', 'Phòng Kinh doanh', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${deptIdMKT}', 'DEPT_MKT', 'Phòng Marketing', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${deptIdBOD}', 'DEPT_BOD', 'Ban Giám đốc (BOD)', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // 2. Nhân viên & Người duyệt mặc định
      const empId1 = 'e0000000-0000-0000-0000-000000000001';
      const empId2 = 'e0000000-0000-0000-0000-000000000002';
      const empId3 = 'e0000000-0000-0000-0000-000000000003';
      const empId4 = 'e0000000-0000-0000-0000-000000000004';
      const empId5 = 'e0000000-0000-0000-0000-000000000005';
      const empId6 = 'e0000000-0000-0000-0000-000000000006';

      await queryRunner.query(`
        INSERT INTO "Employee" ("id", "EmployeeCode", "EmployeeName", "Email", "PhoneNumber", "DepartmentID", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${empId1}', 'EMP_IT_STAFF', 'Nguyễn Văn IT', 'it.staff@test.com', '0901234561', '${deptIdIT}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${empId2}', 'EMP_IT_MGR', 'Trần Văn Trưởng Phòng IT', 'it.manager@test.com', '0901234562', '${deptIdIT}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${empId3}', 'EMP_MKT_STAFF', 'Phạm Thị MKT', 'mkt.staff@test.com', '0901234563', '${deptIdMKT}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${empId4}', 'EMP_MKT_MGR', 'Lê Văn Trưởng Phòng MKT', 'mkt.manager@test.com', '0901234564', '${deptIdMKT}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${empId5}', 'EMP_CFO', 'Nguyễn Thị Kế Toán Trưởng', 'cfo@test.com', '0901234565', '${deptIdACC}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${empId6}', 'EMP_CEO', 'Lê Hoàng Giám Đốc CEO', 'ceo@test.com', '0901234566', '${deptIdBOD}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // 2.5 Chức vụ phê duyệt & Cây phê duyệt
      const posManager = 'fff00000-0000-0000-0000-000000000001';
      const posCFO = 'fff00000-0000-0000-0000-000000000002';

      await queryRunner.query(`
        INSERT INTO "ApprovalPosition" ("id", "PositionCode", "PositionName", "Active")
        VALUES 
        ('${posManager}', 'MANAGER', 'Trưởng phòng', true),
        ('${posCFO}', 'CFO', 'Kế toán trưởng / Giám đốc Tài chính', true);
      `);

      const treeStandard = 'ffee0000-0000-0000-0000-000000000001';
      const treeNodes = JSON.stringify({
        nodes: [
          {
            id: 'f7e00000-0000-0000-0000-000000000001',
            type: 'approver',
            name: 'Trưởng phòng duyệt',
            config: {
              ApprovalType: 'ORG',
              PositionID: posManager,
            },
            next: ['f7e00000-0000-0000-0000-000000000002'],
          },
          {
            id: 'f7e00000-0000-0000-0000-000000000002',
            type: 'approver',
            name: 'CFO phê duyệt',
            config: {
              ApprovalType: 'ORG',
              PositionID: posCFO,
            },
            next: [],
          },
        ],
        startNodeId: 'f7e00000-0000-0000-0000-000000000001',
      });

      await queryRunner.query(`
        INSERT INTO "ApprovalTree" ("id", "TreeName", "Nodes", "Active", "Description")
        VALUES ('${treeStandard}', 'Cây phê duyệt Tiêu chuẩn (2 Bước)', '${treeNodes}', true, 'Trưởng phòng -> CFO');
      `);

      // 3. Đơn vị tính phong phú
      const unitCai = 'f0000000-0000-0000-0000-000000000001';
      const unitThang = 'f0000000-0000-0000-0000-000000000002';
      const unitGoi = 'f0000000-0000-0000-0000-000000000003';
      await queryRunner.query(`
        INSERT INTO "Unit" ("id", "UnitCode", "UnitName", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${unitCai}', 'CAI', 'Cái / Chiếc', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${unitThang}', 'THANG', 'Tháng', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${unitGoi}', 'GOI', 'Gói dịch vụ', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // 4. Chi phí & Sản phẩm đa dạng
      const expCatOpex = 'fc000000-0000-0000-0000-000000000001';
      const expCatCapex = 'fc000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "ExpenseCategory" ("id", "CategoryCode", "CategoryName", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${expCatOpex}', 'EXP_OPEX', 'Chi phí Vận hành (OPEX)', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${expCatCapex}', 'EXP_CAPEX', 'Chi phí Đầu tư (CAPEX)', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const expSubCatOffice = 'ff000000-0000-0000-0000-000000000001';
      const expSubCatServer = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "ExpenseSubCategory" ("id", "SubCategoryCode", "SubCategoryName", "CategoryID", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${expSubCatOffice}', 'EXP_OFFICE', 'Văn phòng phẩm & Thiết bị', '${expCatOpex}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${expSubCatServer}', 'EXP_INFRA', 'Hạ tầng AWS Cloud & Servers', '${expCatCapex}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const expLaptop = 'f0000000-0000-0000-0000-000000000001';
      const expAws = 'f0000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "Expense" ("id", "ExpenseCode", "ExpenseName", "SubCategoryID", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${expLaptop}', 'EXP_LAPTOP', 'Chi phí Laptop nhân viên', '${expSubCatOffice}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${expAws}', 'EXP_AWS', 'Chi phí thuê AWS Cloud Server', '${expSubCatServer}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const prodCatHw = 'fc000000-0000-0000-0000-000000000001';
      const prodCatSw = 'fc000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "ProductCategory" ("id", "CategoryCode", "CategoryName", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${prodCatHw}', 'PROD_HW', 'Thiết bị Phần cứng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${prodCatSw}', 'PROD_SW', 'Dịch vụ Phần mềm & Cloud', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const prodSubLaptop = 'ff000000-0000-0000-0000-000000000001';
      const prodSubCloud = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "ProductSubCategory" ("id", "SubCategoryCode", "SubCategoryName", "CategoryID", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${prodSubLaptop}', 'PROD_LAPTOP', 'Máy tính Laptop', '${prodCatHw}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${prodSubCloud}', 'PROD_CLOUD', 'Dịch vụ Cloud AWS', '${prodCatSw}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const prodDell = 'f0000000-0000-0000-0000-000000000001';
      const prodAws = 'f0000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "Product" ("id", "ProductCode", "ProductName", "SubCategoryID", "DefaultExpenseID", "DefaultUnitID", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${prodDell}', 'PROD_DELL', 'Laptop Dell XPS 13', '${prodSubLaptop}', '${expLaptop}', '${unitCai}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${prodAws}', 'PROD_AWS_EC2', 'AWS EC2 Cloud Server T3.Medium', '${prodSubCloud}', '${expAws}', '${unitThang}', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // 5. Nhiều Kỳ ngân sách & Nhiều Dự toán
      const periodId = 'fe000000-0000-0000-0000-000000000001';
      await queryRunner.query(`
        INSERT INTO "Period" ("id", "PeriodCode", "PeriodName", "BeginDate", "EndDate", "CreatedAt", "UpdatedAt")
        VALUES ('${periodId}', 2026, 'Năm Tài chính 2026', '2026-01-01', '2026-12-31', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const budgetIdIT = 'b0000000-0000-0000-0000-000000000001';
      const budgetIdMKT = 'b0000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "Budget" ("id", "BudgetCode", "BudgetName", "Active", "CreatedAt", "UpdatedAt")
        VALUES ('${budgetIdIT}', 'BUDGET_IT_2026', 'Ngân sách IT 2026', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      await queryRunner.query(`
        INSERT INTO "BudgetApprovalTree" ("id", "BudgetID", "ApprovalTreeID", "Active")
        VALUES ('b0038062-be7a-492e-a1ec-f103ba5edb6e', '${budgetIdIT}', '${treeStandard}', true);
      `);
      await queryRunner.query(`
        INSERT INTO "Budget" ("id", "BudgetCode", "BudgetName", "Active", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${budgetIdMKT}', 'BG_MKT_2026', 'Ngân sách Marketing & Tiếp thị 2026', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      const budgetPeriodId1 = 'bf000000-0000-0000-0000-000000000001';
      const budgetPeriodId2 = 'bf000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "BudgetPeriod" ("id", "BudgetID", "PeriodID", "AllocatedAmount", "EncumberedAmount", "ExpendedAmount", "CreatedAt", "UpdatedAt")
        VALUES 
        ('${budgetPeriodId1}', '${budgetIdIT}', '${periodId}', 500000000.000, 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('${budgetPeriodId2}', '${budgetIdMKT}', '${periodId}', 300000000.000, 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // Phân quyền sử dụng Ngân sách cho phòng IT & phòng Marketing
      await queryRunner.query(`
        INSERT INTO "BudgetDepartment" ("id", "BudgetID", "DepartmentID", "Active", "StartDate", "EndDate", "CreatedAt", "UpdatedAt")
        VALUES 
        ('bd000000-0000-0000-0000-000000000001', '${budgetIdIT}', '${deptIdIT}', true, '2026-01-01', '2026-12-31', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ('bd000000-0000-0000-0000-000000000002', '${budgetIdMKT}', '${deptIdMKT}', true, '2026-01-01', '2026-12-31', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      `);

      // 5.5. Cấu hình sẵn các Post-Functions & Validators ngân sách vào Registry để hiển thị trên UI designer
      await queryRunner.query(`
        INSERT INTO "WorkflowScriptRegistry" ("id", "ScriptCode", "ScriptName", "ScriptType", "ScriptContent", "Active", "IsSystem")
        VALUES 
        ('fcf00000-0000-0000-0000-000000000001', 'BUDGET_HOLD', 'Tạm giữ ngân sách (BUDGET_HOLD)', 'POST_FUNCTION', '/* Built-in Budget Hold */', true, true),
        ('fcf00000-0000-0000-0000-000000000002', 'BUDGET_COMMIT', 'Ghi nhận chi phí thực tế (BUDGET_COMMIT)', 'POST_FUNCTION', '/* Built-in Budget Commit */', true, true),
        ('fcf00000-0000-0000-0000-000000000003', 'BUDGET_CANCEL', 'Hủy giữ ngân sách (BUDGET_CANCEL)', 'POST_FUNCTION', '/* Built-in Budget Cancel */', true, true),
        ('fcf00000-0000-0000-0000-000000000004', 'BUDGET_ADJUST'    , 'Điều chỉnh hạn mức dự toán (BUDGET_ADJUST)', 'POST_FUNCTION', '/* Built-in Budget Adjust */', true, true),
        ('fcf00000-0000-0000-0000-000000000005', 'BUDGET_REMAINING_VALIDATOR', 'Kiểm tra ngân sách khả dụng (BUDGET_REMAINING_VALIDATOR)', 'VALIDATOR', '/* Built-in Budget Remaining Validator */', true, true),
        ('fcf00000-0000-0000-0000-000000000006', 'BUDGET_TRANSFER', 'Điều chuyển ngân sách (BUDGET_TRANSFER)', 'POST_FUNCTION', '/* Built-in Budget Transfer */', true, true),
        ('fcf00000-0000-0000-0000-000000000007', 'APPROVAL_TRANSITION', 'Định tuyến duyệt (APPROVAL_TRANSITION)', 'POST_FUNCTION', '/* Built-in Approval Routing */', true, true),
        ('fcf00000-0000-0000-0000-000000000008', 'CONDITION_APPROVAL_APPROVE', 'Điều kiện: Cây phê duyệt thông qua', 'CONDITION', '/* Built-in condition: APPROVED */', true, true),
        ('fcf00000-0000-0000-0000-000000000009', 'CONDITION_APPROVAL_REJECT', 'Điều kiện: Cây phê duyệt từ chối', 'CONDITION', '/* Built-in condition: REJECTED */', true, true);
      `);

      // 6. Nhiều Quy trình & Nhiều Trạng thái (Statuses & Workflows)
      const statusIdStart = 'f0000000-0000-0000-0000-000000000001';
      const statusIdReview = 'f0000000-0000-0000-0000-000000000002';
      const statusIdCfo = 'f0000000-0000-0000-0000-000000000004';
      const statusIdDone = 'f0000000-0000-0000-0000-000000000003';
      const statusIdDraft = 'f0000000-0000-0000-0000-000000000001';

      await queryRunner.query(`
        INSERT INTO "Status" ("id", "StatusCode", "StatusName", "CategoryID", "Active")
        VALUES 
        ('${statusIdStart}', 'START', 'Bắt đầu (Draft)', 'c0000000-0000-0000-0000-000000000001', true),
        ('${statusIdReview}', 'WAIT_DEPT_APPROVE', 'Chờ Trưởng phòng duyệt', 'c0000000-0000-0000-0000-000000000002', true),
        ('${statusIdCfo}', 'WAIT_CFO_APPROVE', 'Chờ CFO duyệt', 'c0000000-0000-0000-0000-000000000002', true),
        ('${statusIdDone}', 'APPROVED', 'Đã duyệt hoàn thành', 'c0000000-0000-0000-0000-000000000003', true);
      `);

      // Workflow 1: Tờ trình tiêu chuẩn
      const workflowId1 = 'ff000000-0000-0000-0000-000000000001';
      await queryRunner.query(`
        INSERT INTO "Workflow" ("id", "WorkflowCode", "WorkflowName")
        VALUES ('${workflowId1}', 'WF_REQUEST_STD', 'Quy trình Tờ trình mua sắm tiêu chuẩn');
      `);

      const wf1StatusId1 = 'fff00000-0000-0000-0000-000000000001';
      const wf1StatusId2 = 'fff00000-0000-0000-0000-000000000002';
      const wf1StatusId3 = 'fff00000-0000-0000-0000-000000000003';

      const statusIdReject = 'd699b1ad-ebfa-471c-b14c-1cc2d6e28778';

      await queryRunner.query(`
        INSERT INTO "WorkflowStatus" ("id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "PropertiesJSON")
        VALUES 
        ('${wf1StatusId1}', '${workflowId1}', '${statusIdDraft}', 'BẮT_ĐẦU_(DRAFT)', 'Bắt đầu (Draft)', true, '{"ui":{"position":{"x":-96,"y":61},"category":"IN_PROGRESS","allowGlobal":false},"properties":[]}'),
        ('${wf1StatusId2}', '${workflowId1}', '${statusIdReview}', 'CHỜ_TRƯỞNG_PHÒNG_DUYỆT', 'Chờ Trưởng phòng duyệt', false, '{"ui":{"position":{"x":124,"y":134},"category":"IN_PROGRESS","allowGlobal":false},"properties":[]}'),
        ('${wf1StatusId3}', '${workflowId1}', '${statusIdDone}', 'ĐÃ_DUYỆT_HOÀN_THÀNH', 'Đã duyệt hoàn thành', false, '{"ui":{"position":{"x":-19,"y":307},"category":"IN_PROGRESS","allowGlobal":false},"properties":[]}'),
        ('${statusIdReject}', '${workflowId1}', NULL, 'TỪ_CHỐI', 'Từ Chối', false, '{"ui":{"position":{"x":200,"y":265},"category":"DONE","allowGlobal":false},"properties":[],"editable":false}');
      `);

      await queryRunner.query(`
        INSERT INTO "WorkflowStatusTransition" ("id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON")
        VALUES 
        ('fff00000-0000-0000-0000-000000000001', '${workflowId1}', '${wf1StatusId1}', '${wf1StatusId2}', 'Trình duyệt', 'REQUEST_DETAIL', '{"postFunctions":[{"ScriptCode":"BUDGET_HOLD","ScriptName":"Tạm giữ ngân sách (BUDGET_HOLD)","order":1},{"id":"scr00000-0000-0000-0000-000000000007","ScriptCode":"APPROVAL_TRANSITION","ScriptName":"Định tuyến duyệt (APPROVAL_TRANSITION)","ScriptType":"POST_FUNCTION","ScriptContent":"/* Built-in Approval Routing */","Active":true,"IsSystem":true,"Params":{"ApprovalTreeTypeCode":"DEPARTMENT"}}]}'),
        ('fff00000-0000-0000-0000-000000000002', '${workflowId1}', '${wf1StatusId2}', '${wf1StatusId3}', 'Duyệt thông qua', 'REQUEST_DETAIL', '{"conditions":[{"id":"scr00000-0000-0000-0000-000000000008","ScriptCode":"CONDITION_APPROVAL_APPROVE","ScriptName":"Điều kiện: Cây phê duyệt thông qua","ScriptType":"CONDITION","ScriptContent":"/* Built-in condition: APPROVED */","Active":true,"IsSystem":true}]}'),
        ('10347c14-f1e7-4506-8c5e-fb6ced67cf46', '${workflowId1}', '${wf1StatusId2}', '${statusIdReject}', 'Từ chối', NULL, '{"conditions":[{"id":"scr00000-0000-0000-0000-000000000009","ScriptCode":"CONDITION_APPROVAL_REJECT","ScriptName":"Điều kiện: Cây phê duyệt từ chối","ScriptType":"CONDITION","ScriptContent":"/* Built-in condition: REJECTED */","Active":true,"IsSystem":true}]}');
      `);

      // Workflow 2: Tờ trình giá trị cao (Cần CFO duyệt)
      const workflowId2 = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "Workflow" ("id", "WorkflowCode", "WorkflowName")
        VALUES ('${workflowId2}', 'WF_REQUEST_HIGH', 'Quy trình Tờ trình giá trị lớn');
      `);

      const wf2StatusId1 = 'fff00000-0000-0000-0000-000000000004';
      const wf2StatusId2 = 'fff00000-0000-0000-0000-000000000005';
      const wf2StatusId3 = 'fff00000-0000-0000-0000-000000000006';
      const wf2StatusId4 = 'fff00000-0000-0000-0000-000000000007';

      await queryRunner.query(`
        INSERT INTO "WorkflowStatus" ("id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "PropertiesJSON")
        VALUES 
        ('${wf2StatusId1}', '${workflowId2}', '${statusIdStart}', 'START', 'Bắt đầu (Draft)', true, '{}'),
        ('${wf2StatusId2}', '${workflowId2}', '${statusIdReview}', 'WAIT_DEPT_APPROVE', 'Chờ Trưởng phòng duyệt', false, '{}'),
        ('${wf2StatusId3}', '${workflowId2}', '${statusIdCfo}', 'WAIT_CFO_APPROVE', 'Chờ CFO duyệt', false, '{}'),
        ('${wf2StatusId4}', '${workflowId2}', '${statusIdDone}', 'APPROVED', 'Đã duyệt hoàn thành', false, '{}');
      `);

      await queryRunner.query(`
        INSERT INTO "WorkflowStatusTransition" ("id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON")
        VALUES 
        ('fff00000-0000-0000-0000-000000000003', '${workflowId2}', '${wf2StatusId1}', '${wf2StatusId2}', 'Trình duyệt', 'REQUEST_DETAIL', '{"postFunctions": [{"ScriptCode": "BUDGET_HOLD", "ScriptName": "Tạm giữ ngân sách (BUDGET_HOLD)", "order": 1}]}'),
        ('fff00000-0000-0000-0000-000000000004', '${workflowId2}', '${wf2StatusId2}', '${wf2StatusId3}', 'Trưởng phòng duyệt', 'REQUEST_DETAIL', '{}'),
        ('fff00000-0000-0000-0000-000000000005', '${workflowId2}', '${wf2StatusId3}', '${wf2StatusId4}', 'CFO phê duyệt', 'REQUEST_DETAIL', '{}');
      `);

      // Workflow 3: Điều chỉnh / Điều chuyển ngân sách
      const workflowId3 = 'ff000000-0000-0000-0000-000000000003';
      await queryRunner.query(`
        INSERT INTO "Workflow" ("id", "WorkflowCode", "WorkflowName")
        VALUES ('${workflowId3}', 'WF_BUDGET_ADJ', 'Quy trình Điều chỉnh / Điều chuyển ngân sách');
      `);

      const wf3StatusId1 = 'fff00000-0000-0000-0000-000000000008';
      const wf3StatusId2 = 'fff00000-0000-0000-0000-000000000009';
      const wf3StatusId3 = 'fff00000-0000-0000-0000-000000000010';

      await queryRunner.query(`
        INSERT INTO "WorkflowStatus" ("id", "WorkflowID", "StatusID", "StatusCode", "StatusName", "IsInitial", "PropertiesJSON")
        VALUES 
        ('${wf3StatusId1}', '${workflowId3}', '${statusIdStart}', 'START', 'Bắt đầu (Draft)', true, '{}'),
        ('${wf3StatusId2}', '${workflowId3}', '${statusIdReview}', 'WAIT_DEPT_APPROVE', 'Chờ Trưởng phòng duyệt', false, '{}'),
        ('${wf3StatusId3}', '${workflowId3}', '${statusIdDone}', 'APPROVED', 'Đã duyệt hoàn thành', false, '{}');
      `);

      await queryRunner.query(`
        INSERT INTO "WorkflowStatusTransition" ("id", "WorkflowID", "FromStatusID", "ToStatusID", "TransitionName", "ScreenCode", "PropertiesJSON")
        VALUES 
        ('fff00000-0000-0000-0000-000000000006', '${workflowId3}', '${wf3StatusId1}', '${wf3StatusId2}', 'Trình duyệt', 'REQUEST_DETAIL', '{}'),
        ('fff00000-0000-0000-0000-000000000007', '${workflowId3}', '${wf3StatusId2}', '${wf3StatusId3}', 'Duyệt thông qua', 'REQUEST_DETAIL', '{"postFunctions": [{"ScriptCode": "BUDGET_ADJUST", "ScriptName": "Điều chỉnh ngân sách (BUDGET_ADJUST)", "order": 1}, {"ScriptCode": "BUDGET_TRANSFER", "ScriptName": "Điều chuyển ngân sách (BUDGET_TRANSFER)", "order": 2}]}');
      `);

      // 7. Seed các Loại Giao dịch mẫu
      const txCatId = 'fc000000-0000-0000-0000-000000000001';
      await queryRunner.query(`
        INSERT INTO "TransactionTypeCategory" ("id", "CategoryCode", "CategoryName")
        VALUES ('${txCatId}', 'EXECUTE', 'Phân hệ Thực thi');
      `);

      await queryRunner.query(`
        INSERT INTO "TransactionType" ("id", "TransactionTypeCode", "TransactionTypeName", "CategoryID", "CurrentSEQ", "IncrementSEQ", "WorkflowID", "WorkflowCode", "WorkflowName", "TargetEntity")
        VALUES 
        ('ff000000-0000-0000-0000-000000000001', 'REQ_OPEX', 'Đề nghị mua sắm OPEX (Standard)', '${txCatId}', 0, 1, '${workflowId1}', 'WF_REQUEST_STD', 'Quy trình Tờ trình mua sắm tiêu chuẩn', 'Request'),
        ('ff000000-0000-0000-0000-000000000002', 'REQ_CAPEX', 'Đề nghị mua sắm CAPEX (High-value)', '${txCatId}', 0, 1, '${workflowId2}', 'WF_REQUEST_HIGH', 'Quy trình Tờ trình giá trị lớn', 'Request'),
        ('ff000000-0000-0000-0000-000000000003', 'ADV_OFFICE', 'Tạm ứng văn phòng phẩm', '${txCatId}', 0, 1, NULL, NULL, NULL, 'Advance'),
        ('ff000000-0000-0000-0000-000000000004', 'PAY_OFFICE', 'Thanh toán chi phí opex', '${txCatId}', 0, 1, NULL, NULL, NULL, 'Payment'),
        ('ff000000-0000-0000-0000-000000000005', 'BUDGET_CHANGE', 'Yêu cầu điều chỉnh ngân sách', '${txCatId}', 0, 1, '${workflowId3}', 'WF_BUDGET_ADJ', 'Quy trình Điều chỉnh / Điều chuyển ngân sách', 'BudgetChange'),
        ('ff000000-0000-0000-0000-000000000006', 'BUDGET_TRANSFER', 'Yêu cầu điều chuyển ngân sách', '${txCatId}', 0, 1, '${workflowId3}', 'WF_BUDGET_ADJ', 'Quy trình Điều chỉnh / Điều chuyển ngân sách', 'BudgetTransfer');
      `);

      // 8. Seed các mẫu giao dịch thực tế (Sample Data)

      // 8.1. Cập nhật số dư Kỳ ngân sách thiết bị IT 2026 (sau khi seed điều chỉnh + điều chuyển + thực chi)
      // Allocated: 500M, Adjustment: 70M (+50M change, +20M transfer), Expended: 30M
      await queryRunner.query(`
        UPDATE "BudgetPeriod" SET "AdjustmentAmount" = 70000000.000, "ExpendedAmount" = 30000000.000 WHERE id = '${budgetPeriodId1}';
      `);

      // Cập nhật số dư Kỳ ngân sách Marketing 2026 (sau khi seed điều chuyển -20M)
      await queryRunner.query(`
        UPDATE "BudgetPeriod" SET "AdjustmentAmount" = -20000000.000 WHERE id = '${budgetPeriodId2}';
      `);

      // 8.2. Giao dịch Tờ trình Mua sắm (REQ_OPEX-0001) - Trạng thái APPROVED
      const txReqId = 'ff000000-0000-0000-0000-000000000001';
      await queryRunner.query(`
        INSERT INTO "Transaction" ("id", "TransactionSEQ", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "ReferenceID", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedBy")
        VALUES (
          '${txReqId}', 'REQ_OPEX-0001', 'ff000000-0000-0000-0000-000000000001', 'REQ_OPEX', 'Đề nghị mua sắm OPEX (Standard)', 
          'fec00000-0000-0000-0000-000000000001', 'Mua sắm Laptop cho nhân viên mới', '${wf1StatusId3}', 'APPROVED', 'Đã duyệt hoàn thành', 
          '${workflowId1}', 'WF_REQUEST_STD', 'Quy trình Tờ trình mua sắm tiêu chuẩn', '00000000-0000-0000-0000-000000000002'
        );
      `);

      await queryRunner.query(`
        INSERT INTO "Request" ("id", "TransactionNodeID", "Title", "RequesterID", "DepartmentID", "BudgetPeriodID", "ApprovalTreeID", "TotalAmount", "TotalAmountRemaining")
        VALUES ('fec00000-0000-0000-0000-000000000001', '${txReqId}', 'Mua sắm Laptop cho nhân viên mới', '${empId1}', '${deptIdIT}', '${budgetPeriodId1}', '${treeStandard}', 30000000.000, 30000000.000);
      `);

      await queryRunner.query(`
        INSERT INTO "RequestDetail" ("id", "RequestID", "ProductID", "ExpenseID", "UnitID", "Price", "Quantity", "Amount", "QuantityRemaining", "SEQ", "Description")
        VALUES ('fec00000-0000-0000-0000-000000000002', 'fec00000-0000-0000-0000-000000000001', '${prodDell}', '${expLaptop}', '${unitCai}', 30000000.000, 1, 30000000.000, 1, 1, 'Cấp phát laptop làm việc cho nhân viên IT mới tuyển');
      `);

      // Ghi nhận lịch sử duyệt tờ trình
      await queryRunner.query(`
        INSERT INTO "WorkflowHistory" ("id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy")
        VALUES 
        ('f8000000-0000-0000-0000-000000000001', '${txReqId}', NULL, NULL, '${wf1StatusId1}', 'Khởi tạo', 'Bắt đầu', 'Bắt đầu (Draft)', 'Giao dịch được khởi tạo', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000002', '${txReqId}', 'fff00000-0000-0000-0000-000000000001', '${wf1StatusId1}', '${wf1StatusId2}', 'Trình duyệt', 'Bắt đầu (Draft)', 'Chờ Trưởng phòng duyệt', 'Kính gửi sếp duyệt', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000003', '${txReqId}', 'fff00000-0000-0000-0000-000000000002', '${wf1StatusId2}', '${wf1StatusId3}', 'Duyệt thông qua', 'Chờ Trưởng phòng duyệt', 'Đã duyệt hoàn thành', 'Đồng ý phê duyệt', '00000000-0000-0000-0000-000000000002');
      `);

      // Ghi sổ phụ Ledger cho tờ trình
      await queryRunner.query(`
        INSERT INTO "BudgetTransaction" ("id", "BudgetPeriodID", "Amount", "Calculation", "Status", "ReferenceID", "ExecutingDepartmentID")
        VALUES ('b4000000-0000-0000-0000-000000000001', '${budgetPeriodId1}', 30000000.000, '+', 'COMMITTED', '${txReqId}', '${deptIdIT}');
      `);

      // 8.3. Phiếu điều chỉnh ngân sách (BG_CHG-0001) - Trạng thái APPROVED
      const txChgId = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.query(`
        INSERT INTO "Transaction" ("id", "TransactionSEQ", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "ReferenceID", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedBy")
        VALUES (
          '${txChgId}', 'BG_CHG-0001', 'ff000000-0000-0000-0000-000000000005', 'BUDGET_CHANGE', 'Yêu cầu điều chỉnh ngân sách', 
          'c8600000-0000-0000-0000-000000000001', 'Điều chỉnh tăng dự toán Laptop phòng IT Q2/2026', '${wf3StatusId3}', 'APPROVED', 'Đã duyệt hoàn thành', 
          '${workflowId3}', 'WF_BUDGET_ADJ', 'Quy trình Điều chỉnh / Điều chuyển ngân sách', '00000000-0000-0000-0000-000000000002'
        );
      `);

      await queryRunner.query(`
        INSERT INTO "BudgetChange" ("id", "TransactionNodeID", "TransactionSEQ", "Title", "BudgetPeriodID", "Amount", "Status")
        VALUES ('c8600000-0000-0000-0000-000000000001', '${txChgId}', 'BG_CHG-0001', 'Điều chỉnh tăng dự toán Laptop phòng IT Q2/2026', '${budgetPeriodId1}', 50000000.000, 'APPROVED');
      `);

      await queryRunner.query(`
        INSERT INTO "BudgetChangeDetail" ("id", "BudgetChangeID", "ExpenseID", "Calculation", "Amount")
        VALUES ('c8600000-0000-0000-0000-000000000002', 'c8600000-0000-0000-0000-000000000001', '${expLaptop}', '+', 50000000.000);
      `);

      // Ghi lịch sử duyệt điều chỉnh
      await queryRunner.query(`
        INSERT INTO "WorkflowHistory" ("id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy")
        VALUES 
        ('f8000000-0000-0000-0000-000000000004', '${txChgId}', NULL, NULL, '${wf3StatusId1}', 'Khởi tạo', 'Bắt đầu', 'Bắt đầu (Draft)', 'Khởi tạo phiếu', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000005', '${txChgId}', 'fff00000-0000-0000-0000-000000000006', '${wf3StatusId1}', '${wf3StatusId2}', 'Trình duyệt', 'Bắt đầu (Draft)', 'Chờ Trưởng phòng duyệt', 'Đề xuất tăng hạn mức', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000006', '${txChgId}', 'fff00000-0000-0000-0000-000000000007', '${wf3StatusId2}', '${wf3StatusId3}', 'Duyệt thông qua', 'Chờ Trưởng phòng duyệt', 'Đã duyệt hoàn thành', 'Duyệt cấp thêm dự toán', '00000000-0000-0000-0000-000000000002');
      `);

      // Ghi sổ phụ Ledger cho điều chỉnh
      await queryRunner.query(`
        INSERT INTO "BudgetTransaction" ("id", "BudgetPeriodID", "Amount", "Calculation", "Status", "ReferenceID")
        VALUES ('b4000000-0000-0000-0000-000000000002', '${budgetPeriodId1}', 50000000.000, '+', 'ADJUSTED', '${txChgId}');
      `);

      // 8.4. Phiếu điều chuyển ngân sách (BG_TXR-0001) - Trạng thái APPROVED
      const txTxrId = 'ff000000-0000-0000-0000-000000000003';
      await queryRunner.query(`
        INSERT INTO "Transaction" ("id", "TransactionSEQ", "TransactionTypeID", "TransactionTypeCode", "TransactionTypeName", "ReferenceID", "Title", "StatusID", "StatusCode", "StatusName", "WorkflowID", "WorkflowCode", "WorkflowName", "CreatedBy")
        VALUES (
          '${txTxrId}', 'BG_TXR-0001', 'ff000000-0000-0000-0000-000000000006', 'BUDGET_TRANSFER', 'Yêu cầu điều chuyển ngân sách', 
          'f8400000-0000-0000-0000-000000000001', 'Điều chuyển ngân sách thừa từ Marketing sang IT', '${wf3StatusId3}', 'APPROVED', 'Đã duyệt hoàn thành', 
          '${workflowId3}', 'WF_BUDGET_ADJ', 'Quy trình Điều chỉnh / Điều chuyển ngân sách', '00000000-0000-0000-0000-000000000002'
        );
      `);

      await queryRunner.query(`
        INSERT INTO "BudgetTransfer" ("id", "TransactionNodeID", "Title", "SourceBudgetPeriodID", "SourceAmount", "DestinationBudgetPeriodID", "DestinationAmount")
        VALUES ('f8400000-0000-0000-0000-000000000001', '${txTxrId}', 'Điều chuyển ngân sách thừa từ Marketing sang IT', '${budgetPeriodId2}', 20000000.000, '${budgetPeriodId1}', 20000000.000);
      `);

      await queryRunner.query(`
        INSERT INTO "BudgetTransferDetail" ("id", "BudgetTransferID", "SourceExpenseID", "DestinationExpenseID", "Amount")
        VALUES ('f8400000-0000-0000-0000-000000000002', 'f8400000-0000-0000-0000-000000000001', '${expLaptop}', '${expLaptop}', 20000000.000);
      `);

      // Ghi lịch sử duyệt điều chuyển
      await queryRunner.query(`
        INSERT INTO "WorkflowHistory" ("id", "TransactionID", "TransitionID", "FromStatusID", "ToStatusID", "TransitionName", "FromStatusName", "ToStatusName", "Comment", "CreatedBy")
        VALUES 
        ('f8000000-0000-0000-0000-000000000007', '${txTxrId}', NULL, NULL, '${wf3StatusId1}', 'Khởi tạo', 'Bắt đầu', 'Bắt đầu (Draft)', 'Khởi tạo phiếu', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000008', '${txTxrId}', 'fff00000-0000-0000-0000-000000000006', '${wf3StatusId1}', '${wf3StatusId2}', 'Trình duyệt', 'Bắt đầu (Draft)', 'Chờ Trưởng phòng duyệt', 'Đề xuất điều chuyển opex', '00000000-0000-0000-0000-000000000002'),
        ('f8000000-0000-0000-0000-000000000009', '${txTxrId}', 'fff00000-0000-0000-0000-000000000007', '${wf3StatusId2}', '${wf3StatusId3}', 'Duyệt thông qua', 'Chờ Trưởng phòng duyệt', 'Đã duyệt hoàn thành', 'Duyệt thông qua', '00000000-0000-0000-0000-000000000002');
      `);

      // Ghi sổ phụ Ledger cho điều chuyển (1 trừ nguồn, 1 cộng đích)
      await queryRunner.query(`
        INSERT INTO "BudgetTransaction" ("id", "BudgetPeriodID", "Amount", "Calculation", "Status", "ReferenceID")
        VALUES 
        ('b4000000-0000-0000-0000-000000000003', '${budgetPeriodId2}', 20000000.000, '-', 'ADJUSTED', '${txTxrId}'),
        ('b4000000-0000-0000-0000-000000000004', '${budgetPeriodId1}', 20000000.000, '+', 'ADJUSTED', '${txTxrId}');
      `);

      await queryRunner.commitTransaction();
      return { message: 'Đã nạp toàn bộ bộ dữ liệu mẫu mở rộng thành công!' };
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }
  }
}
