import * as bcrypt from 'bcrypt';
import Database from 'better-sqlite3';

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
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"payment.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"payment.Amount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Payment list page',
    },
    {
      id: 'e0000000-0000-0000-0000-000000000007',
      key: 'ADVANCE_FILTER',
      value:
        '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"advance.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"advance.Amount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
      description: 'Filter config for Advance list page',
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

  // 5. Seed WorkflowScriptRegistry system rules
  console.log('Seeding workflow script registry...');
  const scriptRegistryItems = [
    // Conditions
    {
      id: 'd0000000-0000-0000-0000-000000000001',
      ScriptCode: 'CONDITION_APPROVAL_APPROVE',
      ScriptName: 'Điều kiện phê duyệt đạt',
      ScriptType: 'CONDITION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000002',
      ScriptCode: 'CONDITION_APPROVAL_REJECT',
      ScriptName: 'Điều kiện phê duyệt không đạt',
      ScriptType: 'CONDITION',
    },
    // Validators
    {
      id: 'd0000000-0000-0000-0000-000000000003',
      ScriptCode: 'BUDGET_REMAINING_VALIDATOR',
      ScriptName: 'Kiểm tra ngân sách còn lại',
      ScriptType: 'VALIDATOR',
    },
    // Post-functions
    {
      id: 'd0000000-0000-0000-0000-000000000004',
      ScriptCode: 'BUDGET_HOLD',
      ScriptName: 'Giữ ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000005',
      ScriptCode: 'BUDGET_COMMIT',
      ScriptName: 'Chi ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000006',
      ScriptCode: 'BUDGET_CANCEL',
      ScriptName: 'Hủy ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000b',
      ScriptCode: 'BUDGET_CANCEL_ADJUST',
      ScriptName: 'Hủy điều chỉnh/điều chuyển ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000007',
      ScriptCode: 'BUDGET_ADJUST',
      ScriptName: 'Điều chỉnh ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000008',
      ScriptCode: 'BUDGET_TRANSFER',
      ScriptName: 'Điều chuyển ngân sách',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-000000000009',
      ScriptCode: 'ASSIGN_TO_FIELD',
      ScriptName: 'Gán người duyệt',
      ScriptType: 'POST_FUNCTION',
    },
    {
      id: 'd0000000-0000-0000-0000-00000000000a',
      ScriptCode: 'APPROVAL_TRANSITION',
      ScriptName: 'Chuyển bước phê duyệt',
      ScriptType: 'POST_FUNCTION',
    },
  ];

  for (const item of scriptRegistryItems) {
    const exists = db
      .prepare('SELECT id FROM WorkflowScriptRegistry WHERE ScriptCode = ?')
      .get(item.ScriptCode);
    if (!exists) {
      db.prepare(
        'INSERT INTO WorkflowScriptRegistry (id, ScriptCode, ScriptName, ScriptType, IsSystem, Active) VALUES (?, ?, ?, ?, 1, 1)',
      ).run(item.id, item.ScriptCode, item.ScriptName, item.ScriptType);
      console.log(`WorkflowScriptRegistry ${item.ScriptCode} created.`);
    }
  }

  db.close();
}

seed();
