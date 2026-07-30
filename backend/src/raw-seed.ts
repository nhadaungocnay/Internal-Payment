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

  // 5. Seed WorkflowScriptRegistry system rules
  console.log('Seeding workflow script registry...');
  const scriptRegistryItems = [
    // Conditions
    { id: 'd0000000-0000-0000-0000-000000000001', ScriptCode: 'CONDITION_APPROVAL_APPROVE', ScriptName: 'Điều kiện phê duyệt đạt', ScriptType: 'CONDITION' },
    { id: 'd0000000-0000-0000-0000-000000000002', ScriptCode: 'CONDITION_APPROVAL_REJECT', ScriptName: 'Điều kiện phê duyệt không đạt', ScriptType: 'CONDITION' },
    // Validators
    { id: 'd0000000-0000-0000-0000-000000000003', ScriptCode: 'BUDGET_REMAINING_VALIDATOR', ScriptName: 'Kiểm tra ngân sách còn lại', ScriptType: 'VALIDATOR' },
    // Post-functions
    { id: 'd0000000-0000-0000-0000-000000000004', ScriptCode: 'BUDGET_HOLD', ScriptName: 'Giữ ngân sách', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-000000000005', ScriptCode: 'BUDGET_COMMIT', ScriptName: 'Chi ngân sách', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-000000000006', ScriptCode: 'BUDGET_CANCEL', ScriptName: 'Hủy ngân sách', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-000000000007', ScriptCode: 'BUDGET_ADJUST', ScriptName: 'Điều chỉnh ngân sách', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-000000000008', ScriptCode: 'BUDGET_TRANSFER', ScriptName: 'Điều chuyển ngân sách', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-000000000009', ScriptCode: 'ASSIGN_TO_FIELD', ScriptName: 'Gán người duyệt', ScriptType: 'POST_FUNCTION' },
    { id: 'd0000000-0000-0000-0000-00000000000a', ScriptCode: 'APPROVAL_TRANSITION', ScriptName: 'Chuyển bước phê duyệt', ScriptType: 'POST_FUNCTION' },
  ];

  for (const item of scriptRegistryItems) {
    const exists = db
      .prepare('SELECT id FROM WorkflowScriptRegistry WHERE ScriptCode = ?')
      .get(item.ScriptCode);
    if (!exists) {
      db.prepare(
        'INSERT INTO WorkflowScriptRegistry (id, ScriptCode, ScriptName, ScriptType, IsSystem, Active) VALUES (?, ?, ?, ?, 1, 1)'
      ).run(item.id, item.ScriptCode, item.ScriptName, item.ScriptType);
      console.log(`WorkflowScriptRegistry ${item.ScriptCode} created.`);
    }
  }

  db.close();
}

seed();
