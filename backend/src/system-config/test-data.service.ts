import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

@Injectable()
export class TestDataService {
  constructor(private readonly dataSource: DataSource) {}

  async clearTestData(): Promise<{ message: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      const tables = [
        'AdvancePayment',
        'AdvanceRefund',
        'Advance',
        'PaymentRequests',
        'PaymentDetail',
        'PaymentProfile',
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
        'TransactionLink',
        'Transaction',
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
      ];

      const dbType = this.dataSource.options.type as string;

      if (dbType === 'sqlite' || dbType === 'better-sqlite3') {
        await queryRunner.query('PRAGMA foreign_keys = OFF;');
      } else if (dbType === 'mysql' || dbType === 'mariadb') {
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0;');
      } else if (dbType === 'postgres') {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" DISABLE TRIGGER ALL;`,
            );
          } catch (e) {
            console.log(
              `Skipped disabling triggers for ${table}: ${e.message}`,
            );
          }
        }
      } else if (dbType === 'mssql') {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" NOCHECK CONSTRAINT ALL;`,
            );
          } catch (e) {
            console.log(
              `Skipped disabling constraints for ${table}: ${e.message}`,
            );
          }
        }
      }

      for (const table of tables) {
        try {
          if (dbType === 'postgres') {
            await queryRunner.query(`DELETE FROM "${table}"`);
          } else if (dbType === 'mssql') {
            await queryRunner.query(`DELETE FROM "${table}"`);
            try {
              await queryRunner.query(
                `DBCC CHECKIDENT ('${table}', RESEED, 0);`,
              );
            } catch (e) {
              console.log(
                `Skipped reseed checkident for ${table}: ${e.message}`,
              );
            }
          } else {
            await queryRunner.query(`DELETE FROM "${table}"`);
          }
        } catch (err) {
          console.warn(`Failed to clear table ${table}:`, err.message);
        }
      }

      try {
        await queryRunner.query(`DELETE FROM "UserRole" WHERE "UserID" IN (SELECT "id" FROM "User" WHERE "Username" != 'admin')`);
        await queryRunner.query(`DELETE FROM "User" WHERE "Username" != 'admin'`);
      } catch (err) {
        console.warn('Failed to clear test users:', err.message);
      }

      if (dbType === 'sqlite' || dbType === 'better-sqlite3') {
        await queryRunner.query('PRAGMA foreign_keys = ON;');
      } else if (dbType === 'mysql' || dbType === 'mariadb') {
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1;');
      } else if (dbType === 'postgres') {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" ENABLE TRIGGER ALL;`,
            );
          } catch (e) {
            console.log(`Skipped enabling triggers for ${table}: ${e.message}`);
          }
        }
      } else if (dbType === 'mssql') {
        for (const table of tables) {
          try {
            await queryRunner.query(
              `ALTER TABLE "${table}" CHECK CONSTRAINT ALL;`,
            );
          } catch (e) {
            console.log(
              `Skipped enabling constraints for ${table}: ${e.message}`,
            );
          }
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

      await queryRunner.manager.save('Department', [
        {
          id: `${deptIdIT}`,
          DepartmentCode: 'DEPT_IT',
          DepartmentName: 'Phòng Công nghệ Thông tin',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${deptIdACC}`,
          DepartmentCode: 'DEPT_ACC',
          DepartmentName: 'Phòng Kế toán Tài vụ',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${deptIdHR}`,
          DepartmentCode: 'DEPT_HR',
          DepartmentName: 'Phòng Nhân sự & Hành chính',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${deptIdSALES}`,
          DepartmentCode: 'DEPT_SALES',
          DepartmentName: 'Phòng Kinh doanh',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${deptIdMKT}`,
          DepartmentCode: 'DEPT_MKT',
          DepartmentName: 'Phòng Marketing',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${deptIdBOD}`,
          DepartmentCode: 'DEPT_BOD',
          DepartmentName: 'Ban Giám đốc (BOD)',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // 2. Nhân viên & Người duyệt mặc định
      const empId1 = 'e0000000-0000-0000-0000-000000000001';
      const empId2 = 'e0000000-0000-0000-0000-000000000002';
      const empId3 = 'e0000000-0000-0000-0000-000000000003';
      const empId4 = 'e0000000-0000-0000-0000-000000000004';
      const empId5 = 'e0000000-0000-0000-0000-000000000005';
      const empId6 = 'e0000000-0000-0000-0000-000000000006';

      await queryRunner.manager.save('Employee', [
        {
          id: `${empId1}`,
          EmployeeCode: 'EMP_IT_STAFF',
          EmployeeName: 'Nguyễn Văn IT',
          Email: 'it.staff@test.com',
          PhoneNumber: '0901234561',
          DepartmentID: `${deptIdIT}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${empId2}`,
          EmployeeCode: 'EMP_IT_MGR',
          EmployeeName: 'Trần Văn Trưởng Phòng IT',
          Email: 'it.manager@test.com',
          PhoneNumber: '0901234562',
          DepartmentID: `${deptIdIT}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${empId3}`,
          EmployeeCode: 'EMP_MKT_STAFF',
          EmployeeName: 'Phạm Thị MKT',
          Email: 'mkt.staff@test.com',
          PhoneNumber: '0901234563',
          DepartmentID: `${deptIdMKT}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${empId4}`,
          EmployeeCode: 'EMP_MKT_MGR',
          EmployeeName: 'Lê Văn Trưởng Phòng MKT',
          Email: 'mkt.manager@test.com',
          PhoneNumber: '0901234564',
          DepartmentID: `${deptIdMKT}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${empId5}`,
          EmployeeCode: 'EMP_CFO',
          EmployeeName: 'Nguyễn Thị Kế Toán Trưởng',
          Email: 'cfo@test.com',
          PhoneNumber: '0901234565',
          DepartmentID: `${deptIdACC}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${empId6}`,
          EmployeeCode: 'EMP_CEO',
          EmployeeName: 'Lê Hoàng Giám Đốc CEO',
          Email: 'ceo@test.com',
          PhoneNumber: '0901234566',
          DepartmentID: `${deptIdBOD}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // 2.2 Tạo tài khoản đăng nhập cho nhân viên mẫu (dùng chung mật khẩu 'admin')
      const testPasswordHash = await bcrypt.hash('admin', 10);
      await queryRunner.manager.save('User', [
        {
          id: 'f0000000-0000-0000-0000-000000000011',
          Username: 'test_user',
          PasswordHash: testPasswordHash,
          Active: true,
          EmployeeID: `${empId1}`,
        },
        {
          id: 'f0000000-0000-0000-0000-000000000012',
          Username: 'test_manager',
          PasswordHash: testPasswordHash,
          Active: true,
          EmployeeID: `${empId4}`,
        },
        {
          id: 'f0000000-0000-0000-0000-000000000013',
          Username: 'test_accountant',
          PasswordHash: testPasswordHash,
          Active: true,
          EmployeeID: `${empId5}`,
        },
        {
          id: 'f0000000-0000-0000-0000-000000000014',
          Username: 'test_cfo',
          PasswordHash: testPasswordHash,
          Active: true,
          EmployeeID: `${empId6}`,
        },
      ]);

      // 2.3 Gán vai trò cho tài khoản mẫu
      await queryRunner.manager.save('UserRole', [
        {
          id: 'f0000000-0000-0000-0000-000000000021',
          UserID: 'f0000000-0000-0000-0000-000000000011',
          RoleID: '00000000-0000-0000-0000-000000000013', // USER
        },
        {
          id: 'f0000000-0000-0000-0000-000000000022',
          UserID: 'f0000000-0000-0000-0000-000000000012',
          RoleID: '00000000-0000-0000-0000-000000000012', // MANAGER
        },
        {
          id: 'f0000000-0000-0000-0000-000000000023',
          UserID: 'f0000000-0000-0000-0000-000000000013',
          RoleID: '00000000-0000-0000-0000-000000000011', // ACCOUNTANT
        },
        {
          id: 'f0000000-0000-0000-0000-000000000024',
          UserID: 'f0000000-0000-0000-0000-000000000014',
          RoleID: '00000000-0000-0000-0000-000000000010', // CFO
        },
      ]);

      // 2.5 Chức vụ phê duyệt & Cây phê duyệt
      const posManager = 'fff00000-0000-0000-0000-000000000001';
      const posCFO = 'fff00000-0000-0000-0000-000000000002';

      await queryRunner.manager.save('ApprovalPosition', [
        {
          id: `${posManager}`,
          PositionCode: 'MANAGER',
          PositionName: 'Trưởng phòng',
          Active: true,
        },
        {
          id: `${posCFO}`,
          PositionCode: 'CFO',
          PositionName: 'Kế toán trưởng / Giám đốc Tài chính',
          Active: true,
        },
      ]);

      const treeStandard = 'ffee0000-0000-0000-0000-000000000001';
      const treeNodes = {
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
      };

      await queryRunner.manager.save('ApprovalTree', [
        {
          id: `${treeStandard}`,
          TreeName: 'Cây phê duyệt Tiêu chuẩn (2 Bước)',
          Nodes: treeNodes,
          Active: true,
          Description: 'Trưởng phòng -> CFO',
          ApprovalType: 'ORG',
          IsTemplate: false,
        },
        {
          id: 'f0000000-0000-0000-0000-000000000001',
          TreeName: 'Mẫu: Cây Phê Duyệt Đồng Thuận (VOTE)',
          Nodes: { nodes: [] },
          Active: true,
          Description: 'Cây mẫu dùng để biểu quyết 100%',
          ApprovalType: 'VOTE',
          IsTemplate: true,
        },
        {
          id: 'f0000000-0000-0000-0000-000000000002',
          TreeName: 'Mẫu: Bất kỳ ai duyệt cũng được (ANY)',
          Nodes: { nodes: [] },
          Active: true,
          Description: 'Cây mẫu linh hoạt',
          ApprovalType: 'ANY',
          IsTemplate: true,
        },
      ]);

      // 3. Đơn vị tính phong phú
      const unitCai = 'f0000000-0000-0000-0000-000000000001';
      const unitThang = 'f0000000-0000-0000-0000-000000000002';
      const unitGoi = 'f0000000-0000-0000-0000-000000000003';
      await queryRunner.manager.save('Unit', [
        {
          id: `${unitCai}`,
          UnitCode: 'CAI',
          UnitName: 'Cái / Chiếc',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${unitThang}`,
          UnitCode: 'THANG',
          UnitName: 'Tháng',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${unitGoi}`,
          UnitCode: 'GOI',
          UnitName: 'Gói dịch vụ',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // 4. Chi phí & Sản phẩm đa dạng
      const expCatOpex = 'fc000000-0000-0000-0000-000000000001';
      const expCatCapex = 'fc000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('ExpenseCategory', [
        {
          id: `${expCatOpex}`,
          CategoryCode: 'EXP_OPEX',
          CategoryName: 'Chi phí Vận hành (OPEX)',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${expCatCapex}`,
          CategoryCode: 'EXP_CAPEX',
          CategoryName: 'Chi phí Đầu tư (CAPEX)',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const expSubCatOffice = 'ff000000-0000-0000-0000-000000000001';
      const expSubCatServer = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('ExpenseSubCategory', [
        {
          id: `${expSubCatOffice}`,
          SubCategoryCode: 'EXP_OFFICE',
          SubCategoryName: 'Văn phòng phẩm & Thiết bị',
          CategoryID: `${expCatOpex}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${expSubCatServer}`,
          SubCategoryCode: 'EXP_INFRA',
          SubCategoryName: 'Hạ tầng AWS Cloud & Servers',
          CategoryID: `${expCatCapex}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const expLaptop = 'f0000000-0000-0000-0000-000000000001';
      const expAws = 'f0000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('Expense', [
        {
          id: `${expLaptop}`,
          ExpenseCode: 'EXP_LAPTOP',
          ExpenseName: 'Chi phí Laptop nhân viên',
          SubCategoryID: `${expSubCatOffice}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${expAws}`,
          ExpenseCode: 'EXP_AWS',
          ExpenseName: 'Chi phí thuê AWS Cloud Server',
          SubCategoryID: `${expSubCatServer}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const prodCatHw = 'fc000000-0000-0000-0000-000000000001';
      const prodCatSw = 'fc000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('ProductCategory', [
        {
          id: `${prodCatHw}`,
          CategoryCode: 'PROD_HW',
          CategoryName: 'Thiết bị Phần cứng',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${prodCatSw}`,
          CategoryCode: 'PROD_SW',
          CategoryName: 'Dịch vụ Phần mềm & Cloud',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const prodSubLaptop = 'ff000000-0000-0000-0000-000000000001';
      const prodSubCloud = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('ProductSubCategory', [
        {
          id: `${prodSubLaptop}`,
          SubCategoryCode: 'PROD_LAPTOP',
          SubCategoryName: 'Máy tính Laptop',
          CategoryID: `${prodCatHw}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${prodSubCloud}`,
          SubCategoryCode: 'PROD_CLOUD',
          SubCategoryName: 'Dịch vụ Cloud AWS',
          CategoryID: `${prodCatSw}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const prodDell = 'f0000000-0000-0000-0000-000000000001';
      const prodAws = 'f0000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('Product', [
        {
          id: `${prodDell}`,
          ProductCode: 'PROD_DELL',
          ProductName: 'Laptop Dell XPS 13',
          SubCategoryID: `${prodSubLaptop}`,
          DefaultExpenseID: `${expLaptop}`,
          DefaultUnitID: `${unitCai}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${prodAws}`,
          ProductCode: 'PROD_AWS_EC2',
          ProductName: 'AWS EC2 Cloud Server T3.Medium',
          SubCategoryID: `${prodSubCloud}`,
          DefaultExpenseID: `${expAws}`,
          DefaultUnitID: `${unitThang}`,
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // 5. Nhiều Kỳ ngân sách & Nhiều Dự toán
      const periodId = 'fe000000-0000-0000-0000-000000000001';
      await queryRunner.manager.save('Period', [
        {
          id: `${periodId}`,
          PeriodCode: 2026,
          PeriodName: 'Năm Tài chính 2026',
          BeginDate: '2026-01-01',
          EndDate: '2026-12-31',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const budgetIdIT = 'b0000000-0000-0000-0000-000000000001';
      const budgetIdMKT = 'b0000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('Budget', [
        {
          id: `${budgetIdIT}`,
          BudgetCode: 'BUDGET_IT_2026',
          BudgetName: 'Ngân sách IT 2026',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      await queryRunner.manager.save('BudgetApprovalTree', [
        {
          id: 'b0038062-be7a-492e-a1ec-f103ba5edb6e',
          BudgetID: `${budgetIdIT}`,
          ApprovalTreeID: `${treeStandard}`,
          Active: true,
        },
      ]);
      await queryRunner.manager.save('Budget', [
        {
          id: `${budgetIdMKT}`,
          BudgetCode: 'BG_MKT_2026',
          BudgetName: 'Ngân sách Marketing & Tiếp thị 2026',
          Active: true,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      const budgetPeriodId1 = 'bf000000-0000-0000-0000-000000000001';
      const budgetPeriodId2 = 'bf000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('BudgetPeriod', [
        {
          id: `${budgetPeriodId1}`,
          BudgetID: `${budgetIdIT}`,
          PeriodID: `${periodId}`,
          AllocatedAmount: 500000000.0,
          ReservedAmount: 0,
          PayableAmount: 0,
          AdvancedAmount: 0,
          CommittedAmount: 0,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: `${budgetPeriodId2}`,
          BudgetID: `${budgetIdMKT}`,
          PeriodID: `${periodId}`,
          AllocatedAmount: 300000000.0,
          ReservedAmount: 0,
          PayableAmount: 0,
          AdvancedAmount: 0,
          CommittedAmount: 0,
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // Phân quyền sử dụng Ngân sách cho phòng IT & phòng Marketing
      await queryRunner.manager.save('BudgetDepartment', [
        {
          id: 'bd000000-0000-0000-0000-000000000001',
          BudgetID: `${budgetIdIT}`,
          DepartmentID: `${deptIdIT}`,
          Active: true,
          StartDate: '2026-01-01',
          EndDate: '2026-12-31',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
        {
          id: 'bd000000-0000-0000-0000-000000000002',
          BudgetID: `${budgetIdMKT}`,
          DepartmentID: `${deptIdMKT}`,
          Active: true,
          StartDate: '2026-01-01',
          EndDate: '2026-12-31',
          CreatedAt: new Date(),
          UpdatedAt: new Date(),
        },
      ]);

      // 5.5. Cấu hình sẵn các Post-Functions & Validators ngân sách vào Registry để hiển thị trên UI designer
      await queryRunner.manager.save('WorkflowScriptRegistry', [
        {
          id: 'fcf00000-0000-0000-0000-000000000001',
          ScriptCode: 'BUDGET_HOLD',
          ScriptName: 'Tạm giữ ngân sách (BUDGET_HOLD)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Budget Hold */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000002',
          ScriptCode: 'BUDGET_COMMIT',
          ScriptName: 'Ghi nhận chi phí thực tế (BUDGET_COMMIT)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Budget Commit */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000003',
          ScriptCode: 'BUDGET_CANCEL',
          ScriptName: 'Hủy giữ ngân sách (BUDGET_CANCEL)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Budget Cancel */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000004',
          ScriptCode: 'BUDGET_ADJUST',
          ScriptName: 'Điều chỉnh hạn mức dự toán (BUDGET_ADJUST)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Budget Adjust */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000005',
          ScriptCode: 'BUDGET_REMAINING_VALIDATOR',
          ScriptName:
            'Kiểm tra ngân sách khả dụng (BUDGET_REMAINING_VALIDATOR)',
          ScriptType: 'VALIDATOR',
          ScriptContent: '/* Built-in Budget Remaining Validator */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000006',
          ScriptCode: 'BUDGET_TRANSFER',
          ScriptName: 'Điều chuyển ngân sách (BUDGET_TRANSFER)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Budget Transfer */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000007',
          ScriptCode: 'APPROVAL_TRANSITION',
          ScriptName: 'Định tuyến duyệt (APPROVAL_TRANSITION)',
          ScriptType: 'POST_FUNCTION',
          ScriptContent: '/* Built-in Approval Routing */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000008',
          ScriptCode: 'CONDITION_APPROVAL_APPROVE',
          ScriptName: 'Điều kiện: Cây phê duyệt thông qua',
          ScriptType: 'CONDITION',
          ScriptContent: '/* Built-in condition: APPROVED */',
          Active: true,
          IsSystem: true,
        },
        {
          id: 'fcf00000-0000-0000-0000-000000000009',
          ScriptCode: 'CONDITION_APPROVAL_REJECT',
          ScriptName: 'Điều kiện: Cây phê duyệt từ chối',
          ScriptType: 'CONDITION',
          ScriptContent: '/* Built-in condition: REJECTED */',
          Active: true,
          IsSystem: true,
        },
      ]);

      // 6. Nhiều Quy trình & Nhiều Trạng thái (Statuses & Workflows)
      const statusIdStart = 'f0000000-0000-0000-0000-000000000001';
      const statusIdReview = 'f0000000-0000-0000-0000-000000000002';
      const statusIdCfo = 'f0000000-0000-0000-0000-000000000004';
      const statusIdDone = 'f0000000-0000-0000-0000-000000000003';
      const statusIdDraft = 'f0000000-0000-0000-0000-000000000001';
      // Status records are now seeded by SystemSeedService; test-data only creates workflow-specific statuses and data.

      // Workflow 1: Tờ trình tiêu chuẩn
      const workflowId1 = 'ff000000-0000-0000-0000-000000000001';
      await queryRunner.manager.save('Workflow', [
        {
          id: `${workflowId1}`,
          WorkflowCode: 'WF_REQUEST_STD',
          WorkflowName: 'Quy trình Tờ trình mua sắm tiêu chuẩn',
        },
      ]);

      const wf1StatusId1 = 'fff00000-0000-0000-0000-000000000001';
      const wf1StatusId2 = 'fff00000-0000-0000-0000-000000000002';
      const wf1StatusId3 = 'fff00000-0000-0000-0000-000000000003';

      const statusIdReject = 'd699b1ad-ebfa-471c-b14c-1cc2d6e28778';

      await queryRunner.manager.save('WorkflowStatus', [
        {
          id: `${wf1StatusId1}`,
          WorkflowID: `${workflowId1}`,
          StatusID: `${statusIdDraft}`,
          StatusCode: 'BẮT_ĐẦU_(DRAFT)',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {
            ui: {
              position: { x: -96, y: 61 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: `${wf1StatusId2}`,
          WorkflowID: `${workflowId1}`,
          StatusID: `${statusIdReview}`,
          StatusCode: 'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
          StatusName: 'Chờ Trưởng phòng duyệt',
          IsInitial: false,
          PropertiesJSON: {
            ui: {
              position: { x: 124, y: 134 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: `${wf1StatusId3}`,
          WorkflowID: `${workflowId1}`,
          StatusID: `${statusIdDone}`,
          StatusCode: 'ĐÃ_DUYỆT_HOÀN_THÀNH',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          PropertiesJSON: {
            ui: {
              position: { x: -19, y: 307 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: `${statusIdReject}`,
          WorkflowID: `${workflowId1}`,
          StatusID: null,
          StatusCode: 'TỪ_CHỐI',
          StatusName: 'Từ Chối',
          IsInitial: false,
          PropertiesJSON: {
            ui: {
              position: { x: 200, y: 265 },
              category: 'DONE',
              allowGlobal: false,
            },
            properties: [],
            editable: false,
          },
        },
      ]);

      await queryRunner.manager.save('WorkflowStatusTransition', [
        {
          id: 'fff00000-0000-0000-0000-000000000001',
          WorkflowID: `${workflowId1}`,
          FromStatusID: `${wf1StatusId1}`,
          ToStatusID: `${wf1StatusId2}`,
          TransitionName: 'Trình duyệt',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'BUDGET_HOLD',
                ScriptName: 'Tạm giữ ngân sách (BUDGET_HOLD)',
                order: 1,
              },
              {
                id: 'scr00000-0000-0000-0000-000000000007',
                ScriptCode: 'APPROVAL_TRANSITION',
                ScriptName: 'Định tuyến duyệt (APPROVAL_TRANSITION)',
                ScriptType: 'POST_FUNCTION',
                ScriptContent: '/* Built-in Approval Routing */',
                Active: true,
                IsSystem: true,
                Params: { ApprovalTreeTypeCode: 'DEPARTMENT' },
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000002',
          WorkflowID: `${workflowId1}`,
          FromStatusID: `${wf1StatusId2}`,
          ToStatusID: `${wf1StatusId3}`,
          TransitionName: 'Duyệt thông qua',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {
            conditions: [
              {
                id: 'scr00000-0000-0000-0000-000000000008',
                ScriptCode: 'CONDITION_APPROVAL_APPROVE',
                ScriptName: 'Điều kiện: Cây phê duyệt thông qua',
                ScriptType: 'CONDITION',
                ScriptContent: '/* Built-in condition: APPROVED */',
                Active: true,
                IsSystem: true,
              },
            ],
          },
        },
        {
          id: '10347c14-f1e7-4506-8c5e-fb6ced67cf46',
          WorkflowID: `${workflowId1}`,
          FromStatusID: `${wf1StatusId2}`,
          ToStatusID: `${statusIdReject}`,
          TransitionName: 'Từ chối',
          ScreenCode: null,
          PropertiesJSON: {
            conditions: [
              {
                id: 'scr00000-0000-0000-0000-000000000009',
                ScriptCode: 'CONDITION_APPROVAL_REJECT',
                ScriptName: 'Điều kiện: Cây phê duyệt từ chối',
                ScriptType: 'CONDITION',
                ScriptContent: '/* Built-in condition: REJECTED */',
                Active: true,
                IsSystem: true,
              },
            ],
          },
        },
      ]);

      // Workflow 2: Tờ trình giá trị cao (Cần CFO duyệt)
      const workflowId2 = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('Workflow', [
        {
          id: `${workflowId2}`,
          WorkflowCode: 'WF_REQUEST_HIGH',
          WorkflowName: 'Quy trình Tờ trình giá trị lớn',
        },
      ]);

      const wf2StatusId1 = 'fff00000-0000-0000-0000-000000000004';
      const wf2StatusId2 = 'fff00000-0000-0000-0000-000000000005';
      const wf2StatusId3 = 'fff00000-0000-0000-0000-000000000006';
      const wf2StatusId4 = 'fff00000-0000-0000-0000-000000000007';

      await queryRunner.manager.save('WorkflowStatus', [
        {
          id: `${wf2StatusId1}`,
          WorkflowID: `${workflowId2}`,
          StatusID: `${statusIdStart}`,
          StatusCode: 'START',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {},
        },
        {
          id: `${wf2StatusId2}`,
          WorkflowID: `${workflowId2}`,
          StatusID: `${statusIdReview}`,
          StatusCode: 'WAIT_DEPT_APPROVE',
          StatusName: 'Chờ Trưởng phòng duyệt',
          IsInitial: false,
          PropertiesJSON: {},
        },
        {
          id: `${wf2StatusId3}`,
          WorkflowID: `${workflowId2}`,
          StatusID: `${statusIdCfo}`,
          StatusCode: 'WAIT_CFO_APPROVE',
          StatusName: 'Chờ CFO duyệt',
          IsInitial: false,
          PropertiesJSON: {},
        },
        {
          id: `${wf2StatusId4}`,
          WorkflowID: `${workflowId2}`,
          StatusID: `${statusIdDone}`,
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          PropertiesJSON: {},
        },
      ]);

      await queryRunner.manager.save('WorkflowStatusTransition', [
        {
          id: 'fff00000-0000-0000-0000-000000000003',
          WorkflowID: `${workflowId2}`,
          FromStatusID: `${wf2StatusId1}`,
          ToStatusID: `${wf2StatusId2}`,
          TransitionName: 'Trình duyệt',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'BUDGET_HOLD',
                ScriptName: 'Tạm giữ ngân sách (BUDGET_HOLD)',
                order: 1,
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000004',
          WorkflowID: `${workflowId2}`,
          FromStatusID: `${wf2StatusId2}`,
          ToStatusID: `${wf2StatusId3}`,
          TransitionName: 'Trưởng phòng duyệt',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {},
        },
        {
          id: 'fff00000-0000-0000-0000-000000000005',
          WorkflowID: `${workflowId2}`,
          FromStatusID: `${wf2StatusId3}`,
          ToStatusID: `${wf2StatusId4}`,
          TransitionName: 'CFO phê duyệt',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {},
        },
      ]);

      // Workflow 3: Điều chỉnh / Điều chuyển ngân sách
      const workflowId3 = 'ff000000-0000-0000-0000-000000000003';
      await queryRunner.manager.save('Workflow', [
        {
          id: `${workflowId3}`,
          WorkflowCode: 'WF_BUDGET_ADJ',
          WorkflowName: 'Quy trình Điều chỉnh / Điều chuyển ngân sách',
        },
      ]);

      const wf3StatusId1 = 'fff00000-0000-0000-0000-000000000008';
      const wf3StatusId2 = 'fff00000-0000-0000-0000-000000000009';
      const wf3StatusId3 = 'fff00000-0000-0000-0000-000000000010';

      await queryRunner.manager.save('WorkflowStatus', [
        {
          id: `${wf3StatusId1}`,
          WorkflowID: `${workflowId3}`,
          StatusID: `${statusIdStart}`,
          StatusCode: 'START',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {},
        },
        {
          id: `${wf3StatusId2}`,
          WorkflowID: `${workflowId3}`,
          StatusID: `${statusIdReview}`,
          StatusCode: 'WAIT_DEPT_APPROVE',
          StatusName: 'Chờ Trưởng phòng duyệt',
          IsInitial: false,
          PropertiesJSON: {},
        },
        {
          id: `${wf3StatusId3}`,
          WorkflowID: `${workflowId3}`,
          StatusID: `${statusIdDone}`,
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          PropertiesJSON: {},
        },
      ]);

      await queryRunner.manager.save('WorkflowStatusTransition', [
        {
          id: 'fff00000-0000-0000-0000-000000000006',
          WorkflowID: `${workflowId3}`,
          FromStatusID: `${wf3StatusId1}`,
          ToStatusID: `${wf3StatusId2}`,
          TransitionName: 'Trình duyệt',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {},
        },
        {
          id: 'fff00000-0000-0000-0000-000000000007',
          WorkflowID: `${workflowId3}`,
          FromStatusID: `${wf3StatusId2}`,
          ToStatusID: `${wf3StatusId3}`,
          TransitionName: 'Duyệt thông qua',
          ScreenCode: 'REQUEST_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'BUDGET_ADJUST',
                ScriptName: 'Điều chỉnh ngân sách (BUDGET_ADJUST)',
                order: 1,
              },
              {
                ScriptCode: 'BUDGET_TRANSFER',
                ScriptName: 'Điều chuyển ngân sách (BUDGET_TRANSFER)',
                order: 2,
              },
            ],
          },
        },
      ]);

      // 7. Seed các Loại Giao dịch mẫu
      const txCatId = 'fc000000-0000-0000-0000-000000000001';
      await queryRunner.manager.save('TransactionTypeCategory', [
        {
          id: `${txCatId}`,
          CategoryCode: 'EXECUTE',
          CategoryName: 'Phân hệ Thực thi',
        },
      ]);

      await queryRunner.manager.save('TransactionType', [
        {
          id: 'ff000000-0000-0000-0000-000000000001',
          TransactionTypeCode: 'REQ_OPEX',
          TransactionTypeName: 'Đề nghị mua sắm OPEX (Standard)',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: `${workflowId1}`,
          WorkflowCode: 'WF_REQUEST_STD',
          WorkflowName: 'Quy trình Tờ trình mua sắm tiêu chuẩn',
          TargetEntity: 'Request',
        },
        {
          id: 'ff000000-0000-0000-0000-000000000002',
          TransactionTypeCode: 'REQ_CAPEX',
          TransactionTypeName: 'Đề nghị mua sắm CAPEX (High-value)',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: `${workflowId2}`,
          WorkflowCode: 'WF_REQUEST_HIGH',
          WorkflowName: 'Quy trình Tờ trình giá trị lớn',
          TargetEntity: 'Request',
        },
        {
          id: 'ff000000-0000-0000-0000-000000000003',
          TransactionTypeCode: 'ADV_OFFICE',
          TransactionTypeName: 'Tạm ứng văn phòng phẩm',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: null,
          WorkflowCode: null,
          WorkflowName: null,
          TargetEntity: 'Advance',
        },
        {
          id: 'ff000000-0000-0000-0000-000000000004',
          TransactionTypeCode: 'PAY_OFFICE',
          TransactionTypeName: 'Thanh toán chi phí opex',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: null,
          WorkflowCode: null,
          WorkflowName: null,
          TargetEntity: 'Payment',
        },
        {
          id: 'ff000000-0000-0000-0000-000000000005',
          TransactionTypeCode: 'BUDGET_CHANGE',
          TransactionTypeName: 'Yêu cầu điều chỉnh ngân sách',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: `${workflowId3}`,
          WorkflowCode: 'WF_BUDGET_ADJ',
          WorkflowName: 'Quy trình Điều chỉnh / Điều chuyển ngân sách',
          TargetEntity: 'BudgetChange',
        },
        {
          id: 'ff000000-0000-0000-0000-000000000006',
          TransactionTypeCode: 'BUDGET_TRANSFER',
          TransactionTypeName: 'Yêu cầu điều chuyển ngân sách',
          CategoryID: `${txCatId}`,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: `${workflowId3}`,
          WorkflowCode: 'WF_BUDGET_ADJ',
          WorkflowName: 'Quy trình Điều chỉnh / Điều chuyển ngân sách',
          TargetEntity: 'BudgetTransfer',
        },
      ]);

      // 8. Seed các mẫu giao dịch thực tế (Sample Data)

      // 8.1. Cập nhật số dư Kỳ ngân sách thiết bị IT 2026 (sau khi seed điều chỉnh + điều chuyển + thực chi)
      // Allocated: 500M, Adjustment: 70M (+50M change, +20M transfer), Expended: 30M
      await queryRunner.manager.update('BudgetPeriod', budgetPeriodId1, {
        AdjustmentAmount: 70000000.0,
        CommittedAmount: 30000000.0,
      });

      // Cập nhật số dư Kỳ ngân sách Marketing 2026 (sau khi seed điều chuyển -20M)
      await queryRunner.manager.update('BudgetPeriod', budgetPeriodId2, {
        AdjustmentAmount: -20000000.0,
      });

      // 8.2. Giao dịch Tờ trình Mua sắm (REQ_OPEX-0001) - Trạng thái APPROVED
      const txReqId = 'ff000000-0000-0000-0000-000000000001';
      await queryRunner.manager.save('Transaction', [
        {
          id: `${txReqId}`,
          TransactionSEQ: 'REQ_OPEX-0001',
          TransactionTypeID: 'ff000000-0000-0000-0000-000000000001',
          TransactionTypeCode: 'REQ_OPEX',
          TransactionTypeName: 'Đề nghị mua sắm OPEX (Standard)',
          ReferenceID: 'fec00000-0000-0000-0000-000000000001',
          Title: 'Mua sắm Laptop cho nhân viên mới',
          StatusID: `${wf1StatusId3}`,
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          WorkflowID: `${workflowId1}`,
          WorkflowCode: 'WF_REQUEST_STD',
          WorkflowName: 'Quy trình Tờ trình mua sắm tiêu chuẩn',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      await queryRunner.manager.save('Request', [
        {
          id: 'fec00000-0000-0000-0000-000000000001',
          TransactionNodeID: `${txReqId}`,
          Title: 'Mua sắm Laptop cho nhân viên mới',
          RequesterID: `${empId1}`,
          DepartmentID: `${deptIdIT}`,
          BudgetPeriodID: `${budgetPeriodId1}`,
          ApprovalTreeID: `${treeStandard}`,
          TotalAmount: 30000000.0,
          TotalAmountRemaining: 30000000.0,
        },
      ]);

      await queryRunner.manager.save('RequestDetail', [
        {
          id: 'fec00000-0000-0000-0000-000000000002',
          RequestID: 'fec00000-0000-0000-0000-000000000001',
          ProductID: `${prodDell}`,
          ExpenseID: `${expLaptop}`,
          UnitID: `${unitCai}`,
          Price: 30000000.0,
          Quantity: 1,
          Amount: 30000000.0,
          QuantityRemaining: 1,
          SEQ: 1,
          Description: 'Cấp phát laptop làm việc cho nhân viên IT mới tuyển',
        },
      ]);

      // Ghi nhận lịch sử duyệt tờ trình
      await queryRunner.manager.save('WorkflowHistory', [
        {
          id: 'f8000000-0000-0000-0000-000000000001',
          TransactionID: `${txReqId}`,
          TransitionID: null,
          FromStatusID: null,
          ToStatusID: `${wf1StatusId1}`,
          TransitionName: 'Khởi tạo',
          FromStatusName: 'Bắt đầu',
          ToStatusName: 'Bắt đầu (Draft)',
          Comment: 'Giao dịch được khởi tạo',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000002',
          TransactionID: `${txReqId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000001',
          FromStatusID: `${wf1StatusId1}`,
          ToStatusID: `${wf1StatusId2}`,
          TransitionName: 'Trình duyệt',
          FromStatusName: 'Bắt đầu (Draft)',
          ToStatusName: 'Chờ Trưởng phòng duyệt',
          Comment: 'Kính gửi sếp duyệt',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000003',
          TransactionID: `${txReqId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000002',
          FromStatusID: `${wf1StatusId2}`,
          ToStatusID: `${wf1StatusId3}`,
          TransitionName: 'Duyệt thông qua',
          FromStatusName: 'Chờ Trưởng phòng duyệt',
          ToStatusName: 'Đã duyệt hoàn thành',
          Comment: 'Đồng ý phê duyệt',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      // Ghi sổ phụ Ledger cho tờ trình
      await queryRunner.manager.save('BudgetTransaction', [
        {
          id: 'b4000000-0000-0000-0000-000000000001',
          BudgetPeriodID: `${budgetPeriodId1}`,
          Amount: 30000000.0,
          Calculation: '+',
          Status: 'COMMITTED',
          ReferenceID: `${txReqId}`,
          ExecutingDepartmentID: `${deptIdIT}`,
        },
      ]);

      // 8.3. Phiếu điều chỉnh ngân sách (BG_CHG-0001) - Trạng thái APPROVED
      const txChgId = 'ff000000-0000-0000-0000-000000000002';
      await queryRunner.manager.save('Transaction', [
        {
          id: `${txChgId}`,
          TransactionSEQ: 'BG_CHG-0001',
          TransactionTypeID: 'ff000000-0000-0000-0000-000000000005',
          TransactionTypeCode: 'BUDGET_CHANGE',
          TransactionTypeName: 'Yêu cầu điều chỉnh ngân sách',
          ReferenceID: 'c8600000-0000-0000-0000-000000000001',
          Title: 'Điều chỉnh tăng dự toán Laptop phòng IT Q2/2026',
          StatusID: `${wf3StatusId3}`,
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          WorkflowID: `${workflowId3}`,
          WorkflowCode: 'WF_BUDGET_ADJ',
          WorkflowName: 'Quy trình Điều chỉnh / Điều chuyển ngân sách',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      await queryRunner.manager.save('BudgetChange', [
        {
          id: 'c8600000-0000-0000-0000-000000000001',
          TransactionNodeID: `${txChgId}`,
          TransactionSEQ: 'BG_CHG-0001',
          Title: 'Điều chỉnh tăng dự toán Laptop phòng IT Q2/2026',
          BudgetPeriodID: `${budgetPeriodId1}`,
          Amount: 50000000.0,
          Status: 'APPROVED',
        },
      ]);

      await queryRunner.manager.save('BudgetChangeDetail', [
        {
          id: 'c8600000-0000-0000-0000-000000000002',
          BudgetChangeID: 'c8600000-0000-0000-0000-000000000001',
          ExpenseID: `${expLaptop}`,
          Calculation: '+',
          Amount: 50000000.0,
        },
      ]);

      // Ghi lịch sử duyệt điều chỉnh
      await queryRunner.manager.save('WorkflowHistory', [
        {
          id: 'f8000000-0000-0000-0000-000000000004',
          TransactionID: `${txChgId}`,
          TransitionID: null,
          FromStatusID: null,
          ToStatusID: `${wf3StatusId1}`,
          TransitionName: 'Khởi tạo',
          FromStatusName: 'Bắt đầu',
          ToStatusName: 'Bắt đầu (Draft)',
          Comment: 'Khởi tạo phiếu',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000005',
          TransactionID: `${txChgId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000006',
          FromStatusID: `${wf3StatusId1}`,
          ToStatusID: `${wf3StatusId2}`,
          TransitionName: 'Trình duyệt',
          FromStatusName: 'Bắt đầu (Draft)',
          ToStatusName: 'Chờ Trưởng phòng duyệt',
          Comment: 'Đề xuất tăng hạn mức',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000006',
          TransactionID: `${txChgId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000007',
          FromStatusID: `${wf3StatusId2}`,
          ToStatusID: `${wf3StatusId3}`,
          TransitionName: 'Duyệt thông qua',
          FromStatusName: 'Chờ Trưởng phòng duyệt',
          ToStatusName: 'Đã duyệt hoàn thành',
          Comment: 'Duyệt cấp thêm dự toán',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      // Ghi sổ phụ Ledger cho điều chỉnh
      await queryRunner.manager.save('BudgetTransaction', [
        {
          id: 'b4000000-0000-0000-0000-000000000002',
          BudgetPeriodID: `${budgetPeriodId1}`,
          Amount: 50000000.0,
          Calculation: '+',
          Status: 'ADJUSTED',
          ReferenceID: `${txChgId}`,
        },
      ]);

      // 8.4. Phiếu điều chuyển ngân sách (BG_TXR-0001) - Trạng thái APPROVED
      const txTxrId = 'ff000000-0000-0000-0000-000000000003';
      await queryRunner.manager.save('Transaction', [
        {
          id: `${txTxrId}`,
          TransactionSEQ: 'BG_TXR-0001',
          TransactionTypeID: 'ff000000-0000-0000-0000-000000000006',
          TransactionTypeCode: 'BUDGET_TRANSFER',
          TransactionTypeName: 'Yêu cầu điều chuyển ngân sách',
          ReferenceID: 'f8400000-0000-0000-0000-000000000001',
          Title: 'Điều chuyển ngân sách thừa từ Marketing sang IT',
          StatusID: `${wf3StatusId3}`,
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          WorkflowID: `${workflowId3}`,
          WorkflowCode: 'WF_BUDGET_ADJ',
          WorkflowName: 'Quy trình Điều chỉnh / Điều chuyển ngân sách',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      await queryRunner.manager.save('BudgetTransfer', [
        {
          id: 'f8400000-0000-0000-0000-000000000001',
          TransactionNodeID: `${txTxrId}`,
          Title: 'Điều chuyển ngân sách thừa từ Marketing sang IT',
          SourceBudgetPeriodID: `${budgetPeriodId2}`,
          SourceAmount: 20000000.0,
          DestinationBudgetPeriodID: `${budgetPeriodId1}`,
          DestinationAmount: 20000000.0,
        },
      ]);

      await queryRunner.manager.save('BudgetTransferDetail', [
        {
          id: 'f8400000-0000-0000-0000-000000000002',
          BudgetTransferID: 'f8400000-0000-0000-0000-000000000001',
          SourceExpenseID: `${expLaptop}`,
          DestinationExpenseID: `${expLaptop}`,
          Amount: 20000000.0,
        },
      ]);

      // Ghi lịch sử duyệt điều chuyển
      await queryRunner.manager.save('WorkflowHistory', [
        {
          id: 'f8000000-0000-0000-0000-000000000007',
          TransactionID: `${txTxrId}`,
          TransitionID: null,
          FromStatusID: null,
          ToStatusID: `${wf3StatusId1}`,
          TransitionName: 'Khởi tạo',
          FromStatusName: 'Bắt đầu',
          ToStatusName: 'Bắt đầu (Draft)',
          Comment: 'Khởi tạo phiếu',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000008',
          TransactionID: `${txTxrId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000006',
          FromStatusID: `${wf3StatusId1}`,
          ToStatusID: `${wf3StatusId2}`,
          TransitionName: 'Trình duyệt',
          FromStatusName: 'Bắt đầu (Draft)',
          ToStatusName: 'Chờ Trưởng phòng duyệt',
          Comment: 'Đề xuất điều chuyển opex',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f8000000-0000-0000-0000-000000000009',
          TransactionID: `${txTxrId}`,
          TransitionID: 'fff00000-0000-0000-0000-000000000007',
          FromStatusID: `${wf3StatusId2}`,
          ToStatusID: `${wf3StatusId3}`,
          TransitionName: 'Duyệt thông qua',
          FromStatusName: 'Chờ Trưởng phòng duyệt',
          ToStatusName: 'Đã duyệt hoàn thành',
          Comment: 'Duyệt thông qua',
          CreatedBy: '00000000-0000-0000-0000-000000000002',
        },
      ]);

      // Ghi sổ phụ Ledger cho điều chuyển (1 trừ nguồn, 1 cộng đích)
      await queryRunner.manager.save('BudgetTransaction', [
        {
          id: 'b4000000-0000-0000-0000-000000000003',
          BudgetPeriodID: `${budgetPeriodId2}`,
          Amount: 20000000.0,
          Calculation: '-',
          Status: 'ADJUSTED',
          ReferenceID: `${txTxrId}`,
        },
        {
          id: 'b4000000-0000-0000-0000-000000000004',
          BudgetPeriodID: `${budgetPeriodId1}`,
          Amount: 20000000.0,
          Calculation: '+',
          Status: 'ADJUSTED',
          ReferenceID: `${txTxrId}`,
        },
      ]);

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
