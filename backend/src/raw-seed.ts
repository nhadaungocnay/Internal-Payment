// Standalone one-time CLI seed script, not application runtime code
import * as bcrypt from 'bcrypt';
import Database from 'better-sqlite3';

// ttnb#400: deprecated. Production seeding lives in SystemSeedService
// (runs on bootstrap against SQL Server). This CLI only regenerates the
// legacy SQLite dev database and is kept behind an explicit opt-in.
if (process.env.ALLOW_SQLITE_RAW_SEED !== 'true') {
  // eslint-disable-next-line no-console
  console.error(
    'raw-seed is deprecated (SQLite dev only). Use the app bootstrap seed on SQL Server instead. Set ALLOW_SQLITE_RAW_SEED=true to force.',
  );
  process.exit(1);
}

async function seed() {
  const db = new Database('dev.sqlite');

  console.log('Seeding admin user...');

  // 1. Create ADMIN role
  const roleCode = 'ADMIN';
  const roleName = 'System Administrator';
  let roleId = '00000000-0000-0000-0000-000000000001';

  const roleExists = db
    .prepare('SELECT id FROM Role WHERE RoleCode = ?')
    .get(roleCode);
  if (!roleExists) {
    db.prepare(
      'INSERT INTO Role (id, RoleCode, RoleName) VALUES (?, ?, ?)',
    ).run(roleId, roleCode, roleName);
    console.log('Admin role created.');
  } else {
    roleId = (roleExists as any).id;
  }

  // 2. Create admin user
  const username = 'admin';
  const password = 'admin'; // For simplicity, we use admin/admin
  const userId = '00000000-0000-0000-0000-000000000002';

  const userExists = db
    .prepare('SELECT id FROM User WHERE Username = ?')
    .get(username);
  if (!userExists) {
    const hash = await bcrypt.hash('admin', 10);
    db.prepare(
      `
      INSERT INTO User (id, Username, PasswordHash, Active, EmployeeID)
      VALUES (?, ?, ?, 1, ?)
    `,
    ).run(userId, username, hash, 'e0000000-0000-0000-0000-000000000002');
    console.log('Admin user created with credentials admin / admin');

    // 3. Assign role to user
    db.prepare(
      `
      INSERT INTO UserRole (id, UserID, RoleID)
      VALUES (?, ?, ?)
    `,
    ).run('00000000-0000-0000-0000-000000000003', userId, roleId);
    console.log('Role assigned to admin.');
  } else {
    console.log(
      'Admin user already exists. Login with admin / admin (or whatever password it was created with).',
    );
  }

  // 4. Seed Status Categories
  console.log('Seeding status categories...');
  const categories = [
    {
      id: 'c0000000-0000-0000-0000-000000000001',
      CategoryCode: 'TO_DO',
      CategoryName: 'Cần thực hiện',
      BackgroundColor: '#f4f5f7',
      BorderColor: '#dfe1e6',
      TextColor: '#42526e',
    },
    {
      id: 'c0000000-0000-0000-0000-000000000002',
      CategoryCode: 'IN_PROGRESS',
      CategoryName: 'Đang xử lý',
      BackgroundColor: '#deebff',
      BorderColor: '#b3d4ff',
      TextColor: '#0747a6',
    },
    {
      id: 'c0000000-0000-0000-0000-000000000003',
      CategoryCode: 'DONE',
      CategoryName: 'Hoàn thành',
      BackgroundColor: '#e3fcef',
      BorderColor: '#abf5d1',
      TextColor: '#006644',
    },
    {
      id: 'c0000000-0000-0000-0000-000000000004',
      CategoryCode: 'CANCELLED',
      CategoryName: 'Huỷ bỏ',
      BackgroundColor: '#ffebe6',
      BorderColor: '#ffbdad',
      TextColor: '#bf2600',
    },
    {
      id: 'c0000000-0000-0000-0000-000000000005',
      CategoryCode: 'PENDING',
      CategoryName: 'Tạm dừng',
      BackgroundColor: '#fffae6',
      BorderColor: '#ffe380',
      TextColor: '#ff8b00',
    },
  ];

  for (const cat of categories) {
    const exists = db
      .prepare('SELECT id FROM StatusCategory WHERE CategoryCode = ?')
      .get(cat.CategoryCode);
    if (!exists) {
      db.prepare(
        `
        INSERT INTO StatusCategory (id, CategoryCode, CategoryName, BackgroundColor, BorderColor, TextColor, Active)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `,
      ).run(
        cat.id,
        cat.CategoryCode,
        cat.CategoryName,
        cat.BackgroundColor,
        cat.BorderColor,
        cat.TextColor,
      );
      console.log(`Status Category ${cat.CategoryCode} created.`);
    }
  }

  // 4.1 Seed Status
  console.log('Seeding statuses...');
  const statuses = [
    {
      id: 'f0000000-0000-0000-0000-000000000001',
      StatusCode: 'START',
      StatusName: 'Bắt đầu (Draft)',
      CategoryID: 'c0000000-0000-0000-0000-000000000001',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000002',
      StatusCode: 'AWAITING_APPROVAL',
      StatusName: 'Chờ phê duyệt',
      CategoryID: 'c0000000-0000-0000-0000-000000000002',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000003',
      StatusCode: 'APPROVED',
      StatusName: 'Đã duyệt',
      CategoryID: 'c0000000-0000-0000-0000-000000000003',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000005',
      StatusCode: 'REJECTED',
      StatusName: 'Đã từ chối',
      CategoryID: 'c0000000-0000-0000-0000-000000000004',
    },
    {
      id: 'f0000000-0000-0000-0000-000000000006',
      StatusCode: 'PENDING',
      StatusName: 'Tạm dừng',
      CategoryID: 'c0000000-0000-0000-0000-000000000005',
    },
  ];

  for (const status of statuses) {
    const exists = db
      .prepare('SELECT id FROM Status WHERE StatusCode = ?')
      .get(status.StatusCode);
    if (!exists) {
      db.prepare(
        'INSERT INTO Status (id, StatusCode, StatusName, CategoryID, Active) VALUES (?, ?, ?, ?, 1)',
      ).run(status.id, status.StatusCode, status.StatusName, status.CategoryID);
      console.log(`Status ${status.StatusCode} created.`);
    }
  }

  // 4.2 Seed SystemConfig filter configs
  console.log('Seeding system config filter configs...');
  const filterConfigs = [
    {
      id: 'e0000000-0000-0000-0000-000000000003',
      key: 'REQUEST_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"req.BuyerID","label":"Người mua hàng","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"req.BudgetPeriodID","label":"Nguồn ngân sách","type":"api-select","apiUrl":"/v1/budgets/periods","labelField":"BudgetPeriodName","valueField":"id","defaultOp":"in"},{"key":"req.ApprovalTreeID","label":"Cây phê duyệt","type":"api-select","apiUrl":"/approval/trees?isTemplate=false&ApprovalTreeType=DEPARTMENT","labelField":"TreeName","valueField":"id","defaultOp":"in"},{"key":"req.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Request list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000004',
      key: 'BUDGET_CHANGE_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"change.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"change.BudgetPeriodID","label":"Nguồn ngân sách","type":"api-select","apiUrl":"/v1/budgets/periods","labelField":"BudgetPeriodName","valueField":"id","defaultOp":"in"},{"key":"change.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Budget Change list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000005',
      key: 'BUDGET_TRANSFER_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"transfer.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"transfer.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Budget Transfer list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000006',
      key: 'PAYMENT_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"pmt.PaymentType","label":"Loại thanh toán","type":"api-select","apiUrl":"/v1/transaction-types?TargetEntity=Payment&includeInactive=true","labelField":"PaymentBehavior","valueField":"PaymentBehavior","defaultOp":"in"},{"key":"pmt.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"pmt.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Payment list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000007',
      key: 'ADVANCE_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"adv.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"adv.AdvanceAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Advance list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000008',
      key: 'ADVANCE_REFUND_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"refund.AdvanceID","label":"Phiếu tạm ứng","type":"api-select","apiUrl":"/v1/advance","labelField":"Title","valueField":"id","defaultOp":"in"},{"key":"refund.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"refund.Amount","label":"Số tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Advance Refund list page',
    },
  ];

  for (const conf of filterConfigs) {
    const exists = db
      .prepare('SELECT id FROM SystemConfig WHERE ConfigKey = ?')
      .get(conf.key);
    if (!exists) {
      db.prepare(
        'INSERT INTO SystemConfig (id, ConfigKey, ConfigValue, DataType, Description) VALUES (?, ?, ?, ?, ?)',
      ).run(conf.id, conf.key, conf.value, 'json', conf.description);
      console.log(`SystemConfig ${conf.key} created.`);
    }
  }

  // 4.3 Seed Identity whitelist configs (v1.38.0)
  const identityConfigs = [
    {
      id: 'e0000000-0000-0000-0000-000000000030',
      key: 'EMPLOYEE_REQUIRED_WHITELIST',
      value: 'ADMIN,SYSTEM',
      type: 'string',
      description: 'Roles bypass EMPLOYEE_REQUIRED_ON_WRITE',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000031',
      key: 'EMPLOYEE_REQUIRED_WHITELIST_READ',
      value: 'ADMIN,CFO',
      type: 'string',
      description: 'Roles bypass read block',
    },
  ];
  for (const conf of identityConfigs) {
    const exists = db
      .prepare('SELECT id FROM SystemConfig WHERE ConfigKey = ?')
      .get(conf.key);
    if (!exists) {
      db.prepare(
        'INSERT INTO SystemConfig (id, ConfigKey, ConfigValue, DataType, Description) VALUES (?, ?, ?, ?, ?)',
      ).run(conf.id, conf.key, conf.value, conf.type, conf.description);
      console.log(`SystemConfig ${conf.key} created.`);
    }
  }

  // 5. Seed WorkflowScriptRegistry system rules
  console.log('Seeding workflow script registry...');
  const scriptRegistryItems = [
    // Conditions
    {
      id: 'd0000000-0000-0000-0000-000000000001',
      ScriptCode: 'CONDITION_APPROVAL_APPROVE',
      ScriptName: 'Điều kiện phê duyệt đạt',
      ScriptType: 'CONDITION',
      Category: 'APPROVAL',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_APPROVAL',
      RecipeRole: 'APPROVE_CONDITION',
      Description:
        'Kiểm tra xem nút bấm phê duyệt (Approve) có được nhấn và thỏa mãn số lượng/chức danh người duyệt hay không.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000002',
      ScriptCode: 'CONDITION_APPROVAL_REJECT',
      ScriptName: 'Điều kiện phê duyệt không đạt',
      ScriptType: 'CONDITION',
      Category: 'APPROVAL',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_APPROVAL',
      RecipeRole: 'REJECT_CONDITION',
      Description: 'Kiểm tra xem hành động là Từ chối (Reject) phê duyệt.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000019',
      ScriptCode: 'CONDITION_BUDGET_PASS',
      ScriptName: 'Điều kiện ngân sách hợp lệ (Pass)',
      ScriptType: 'CONDITION',
      Category: 'BUDGET',
      Tags: JSON.stringify([
        'PAY-TYPE2',
        'PAY-TYPE3',
        'PAY-TYPE4',
        'ADV',
        'COMMON',
      ]),
      RecipeGroup: 'RECIPE_PAY_TYPE3',
      RecipeRole: 'BRANCH_PASS',
      Description:
        'Kiểm tra số dư khả dụng đủ cho giao dịch và chính sách ngân sách không bắt buộc phê duyệt quản lý quỹ.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000001a',
      ScriptCode: 'CONDITION_BUDGET_FAIL',
      ScriptName: 'Điều kiện vượt ngân sách (Fail)',
      ScriptType: 'CONDITION',
      Category: 'BUDGET',
      Tags: JSON.stringify([
        'PAY-TYPE2',
        'PAY-TYPE3',
        'PAY-TYPE4',
        'ADV',
        'COMMON',
      ]),
      RecipeGroup: 'RECIPE_PAY_TYPE3',
      RecipeRole: 'BRANCH_FAIL',
      Description:
        'Kiểm tra khi số dư khả dụng không đủ (chính sách REQUIRE_MANAGER_APPROVAL) hoặc chính sách ALWAYS_REQUIRE_APPROVAL.',
    },
    // Validators
    {
      id: 'd0000000-0000-0000-0000-000000000003',
      ScriptCode: 'BUDGET_REMAINING_VALIDATOR',
      ScriptName: 'Kiểm tra ngân sách còn lại',
      ScriptType: 'VALIDATOR',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE2', 'PAY-TYPE3', 'PAY-TYPE4', 'ADV']),
      RecipeGroup: 'RECIPE_BUDGET_GENERAL',
      RecipeRole: 'VALIDATOR',
      Description:
        'Kiểm tra ngân sách còn lại (Khả dụng) của kỳ ngân sách có đủ để thực hiện giao dịch hay không.',
    },
    // Post-functions
    {
      id: 'd0000000-0000-0000-0000-000000000004',
      ScriptCode: 'BUDGET_HOLD',
      ScriptName: 'Giữ ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_BUDGET_GENERAL',
      RecipeRole: 'SUBMIT_HOLD',
      Description: 'Tăng số tiền vào cột ReservedAmount của BudgetPeriod.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000c',
      ScriptCode: 'MASTER_TYPE1_LOCK',
      ScriptName: 'Khóa Master Type 1',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['PAY-TYPE1']),
      RecipeGroup: 'RECIPE_PAY_TYPE1',
      RecipeRole: 'SUBMIT_LOCK',
      Description:
        'Khóa dữ liệu của thanh toán Master (Type 1: Lô Thanh toán nhiều Tờ trình, Type 4: Master Tạm ứng) không cho phép sửa/xóa các child requests bên trong khi bắt đầu trình duyệt.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000d',
      ScriptCode: 'MASTER_TYPE4_LOCK',
      ScriptName: 'Khóa Master Type 4',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['PAY-TYPE4']),
      RecipeGroup: 'RECIPE_ADVANCE',
      RecipeRole: 'SUBMIT_LOCK',
      Description:
        'Khóa dữ liệu của thanh toán Master (Type 1: Lô Thanh toán nhiều Tờ trình, Type 4: Master Tạm ứng) không cho phép sửa/xóa các child requests bên trong khi bắt đầu trình duyệt.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000e',
      ScriptCode: 'CHILD_PAYMENT_HOLD',
      ScriptName: 'Hold ngân sách thanh toán con',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE1']),
      RecipeGroup: 'RECIPE_PAY_TYPE1',
      RecipeRole: 'CHILD_HOLD',
      Description:
        'Thực hiện giữ (Hold) ngân sách tương ứng với từng loại thanh toán (Thanh toán con, Thanh toán Type 2 - Đề nghị trực tiếp, Type 3 - Theo hợp đồng).',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000f',
      ScriptCode: 'PAYMENT_TYPE2_HOLD',
      ScriptName: 'Hold ngân sách thanh toán Type 2',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE2']),
      RecipeGroup: 'RECIPE_PAY_TYPE2',
      RecipeRole: 'SUBMIT_HOLD',
      Description:
        'Thực hiện giữ (Hold) ngân sách tương ứng với từng loại thanh toán (Thanh toán con, Thanh toán Type 2 - Đề nghị trực tiếp, Type 3 - Theo hợp đồng).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000010',
      ScriptCode: 'PAYMENT_TYPE3_HOLD',
      ScriptName: 'Hold ngân sách thanh toán Type 3',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE3']),
      RecipeGroup: 'RECIPE_PAY_TYPE3',
      RecipeRole: 'SUBMIT_HOLD',
      Description:
        'Thực hiện giữ (Hold) ngân sách tương ứng với từng loại thanh toán (Thanh toán con, Thanh toán Type 2 - Đề nghị trực tiếp, Type 3 - Theo hợp đồng).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000011',
      ScriptCode: 'PAYMENT_BUDGET_COMMIT',
      ScriptName: 'Commit chi ngân sách thanh toán',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE2', 'PAY-TYPE3']),
      RecipeGroup: 'RECIPE_PAY_TYPE3',
      RecipeRole: 'APPROVE_COMMIT',
      Description:
        'Thực chi ngân sách chuyên biệt dành riêng cho module Payment (thay thế/bổ sung cho BUDGET_COMMIT chung).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000012',
      ScriptCode: 'CHILD_PAYMENT_CANCEL',
      ScriptName: 'Hủy hold ngân sách thanh toán con',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE1']),
      RecipeGroup: 'RECIPE_PAY_TYPE1',
      RecipeRole: 'CHILD_CANCEL',
      Description:
        'Các nghiệp vụ Hủy giữ ngân sách (Cancel) tương ứng với từng cấu trúc thanh toán.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000013',
      ScriptCode: 'PAYMENT_TYPE2_CANCEL',
      ScriptName: 'Hủy hold ngân sách thanh toán Type 2',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE2']),
      RecipeGroup: 'RECIPE_PAY_TYPE2',
      RecipeRole: 'REJECT_CANCEL',
      Description:
        'Các nghiệp vụ Hủy giữ ngân sách (Cancel) tương ứng với từng cấu trúc thanh toán.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000014',
      ScriptCode: 'PAYMENT_STANDARD_CANCEL',
      ScriptName: 'Hủy hold ngân sách thanh toán chuẩn',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['PAY-TYPE3', 'PAY-TYPE4']),
      RecipeGroup: 'RECIPE_PAY_TYPE3',
      RecipeRole: 'REJECT_CANCEL',
      Description:
        'Các nghiệp vụ Hủy giữ ngân sách (Cancel) tương ứng với từng cấu trúc thanh toán.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000015',
      ScriptCode: 'PAYMENT_PROFILE_UPDATE',
      ScriptName: 'Cập nhật trạng thái hồ sơ thanh toán',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['PAY-TYPE2', 'PAY-TYPE3']),
      RecipeGroup: 'RECIPE_PAYMENT_LIFECYCLE',
      RecipeRole: 'PROFILE_UPDATE',
      Description:
        'Cập nhật trạng thái Hồ sơ thanh toán (Payment Profile) khi quy trình hoàn tất hoặc thay đổi.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000016',
      ScriptCode: 'PAYMENT_REQUEST_STATUS_UPDATE',
      ScriptName: 'Đồng bộ trạng thái tờ trình',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['PAY-TYPE1']),
      RecipeGroup: 'RECIPE_PAY_TYPE1',
      RecipeRole: 'SYNC_REQUEST',
      Description:
        'Đồng bộ/Cập nhật lại trạng thái của các Tờ trình (Request) liên kết khi Thanh toán Master được duyệt.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000017',
      ScriptCode: 'PAYMENT_ADVANCE_CLEARING',
      ScriptName: 'Cấn trừ / hoàn ứng',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['PAY-TYPE4']),
      RecipeGroup: 'RECIPE_PAY_TYPE2',
      RecipeRole: 'CLEARING',
      Description:
        'Xử lý nghiệp vụ hoàn ứng/cấn trừ tạm ứng (Clearing) khi thanh toán được chi thực tế.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000018',
      ScriptCode: 'ADVANCE_REFUND_APPROVE',
      ScriptName: 'Duyệt phiếu hoàn tạm ứng',
      ScriptType: 'POST_FUNCTION',
      Category: 'PAYMENT',
      Tags: JSON.stringify(['ADV-REFUND']),
      RecipeGroup: 'RECIPE_ADVANCE',
      RecipeRole: 'REFUND_APPROVE',
      Description:
        'Khi phiếu Hoàn tạm ứng (AdvanceRefund) được duyệt: trừ RemainingClearingAmount của Tạm ứng gốc và nhả quỹ HOLD_ADVANCE tương ứng.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000005',
      ScriptCode: 'BUDGET_COMMIT',
      ScriptName: 'Chi ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_BUDGET_GENERAL',
      RecipeRole: 'APPROVE_COMMIT',
      Description:
        'Ghi nhận đã chi tiền (thực chi). Tăng CommittedAmount và giảm các quỹ tạm giữ tương ứng.',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000006',
      ScriptCode: 'BUDGET_CANCEL',
      ScriptName: 'Hủy ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_BUDGET_GENERAL',
      RecipeRole: 'REJECT_CANCEL',
      Description:
        'Giải phóng ngân sách đã giữ (giảm ReservedAmount). Thường dùng ở các nút Hủy/Từ chối.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000b',
      ScriptCode: 'BUDGET_CANCEL_ADJUST',
      ScriptName: 'Hủy điều chỉnh/điều chuyển ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['BUDGET-ADJ']),
      RecipeGroup: 'RECIPE_BUDGET_ADJUST',
      RecipeRole: 'CANCEL',
      Description:
        'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000007',
      ScriptCode: 'BUDGET_ADJUST',
      ScriptName: 'Điều chỉnh ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['BUDGET-ADJ']),
      RecipeGroup: 'RECIPE_BUDGET_ADJUST',
      RecipeRole: 'EXECUTE',
      Description:
        'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000008',
      ScriptCode: 'BUDGET_TRANSFER',
      ScriptName: 'Điều chuyển ngân sách',
      ScriptType: 'POST_FUNCTION',
      Category: 'BUDGET',
      Tags: JSON.stringify(['BUDGET-TRANSFER']),
      RecipeGroup: 'RECIPE_BUDGET_TRANSFER',
      RecipeRole: 'EXECUTE',
      Description:
        'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000009',
      ScriptCode: 'ASSIGN_TO_FIELD',
      ScriptName: 'Gán người duyệt',
      ScriptType: 'POST_FUNCTION',
      Category: 'SYSTEM',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_SYSTEM',
      RecipeRole: 'ASSIGNMENT',
      Description:
        'Tự động gán một UserID cụ thể vào một trường trên phiếu (Ví dụ: Gán Kế toán thanh toán vào lúc chuyển trạng thái).',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000a',
      ScriptCode: 'APPROVAL_TRANSITION',
      ScriptName: 'Chuyển bước phê duyệt',
      ScriptType: 'POST_FUNCTION',
      Category: 'APPROVAL',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_APPROVAL',
      RecipeRole: 'ROUTER',
      Description:
        'Đẩy trạng thái của quy trình nội bộ Approval Tree lên bước tiếp theo. Thường chạy ở nút Duyệt của các cấp trung gian.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000b',
      ScriptCode: 'NOTIFICATION_EVENT',
      ScriptName: 'Kích hoạt Sự kiện Thông báo',
      ScriptType: 'POST_FUNCTION',
      Category: 'SYSTEM',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_NOTIFICATION',
      RecipeRole: 'EVENT_DISPATCHER',
      Description:
        'Bắn sự kiện thông báo (Notification Scheme) để gửi tin nhắn In-App / Email theo cấu hình quy tắc khi chuyển trạng thái.',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000c',
      ScriptCode: 'FIRE_EVENT',
      ScriptName: 'Kích hoạt Sự kiện (FIRE_EVENT legacy)',
      ScriptType: 'POST_FUNCTION',
      Category: 'SYSTEM',
      Tags: JSON.stringify(['COMMON']),
      RecipeGroup: 'RECIPE_NOTIFICATION',
      RecipeRole: 'EVENT_DISPATCHER',
      Description:
        'Bắn sự kiện hệ thống hoặc workflow qua Pub/Sub EventEmitter2.',
    },
  ];

  for (const item of scriptRegistryItems) {
    const exists = db
      .prepare('SELECT id FROM WorkflowScriptRegistry WHERE ScriptCode = ?')
      .get(item.ScriptCode);
    if (!exists) {
      db.prepare(
        'INSERT INTO WorkflowScriptRegistry (id, ScriptCode, ScriptName, ScriptType, Category, Tags, RecipeGroup, RecipeRole, IsSystem, Active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)',
      ).run(
        item.id,
        item.ScriptCode,
        item.ScriptName,
        item.ScriptType,
        item.Category || null,
        item.Tags || null,
        item.RecipeGroup || null,
        item.RecipeRole || null,
      );
      console.log(`WorkflowScriptRegistry ${item.ScriptCode} created.`);
    } else {
      db.prepare(
        'UPDATE WorkflowScriptRegistry SET RecipeGroup = ?, RecipeRole = ? WHERE ScriptCode = ?',
      ).run(item.RecipeGroup || null, item.RecipeRole || null, item.ScriptCode);
    }
  }

  db.close();
}

seed();
