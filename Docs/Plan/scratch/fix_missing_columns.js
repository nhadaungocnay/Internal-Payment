const fs = require('fs');
const path = require('path');

const entitiesDir = path.join(__dirname, '../backend/src/entities');

function insertAfterPrimaryKey(content, insertion) {
  if (content.includes(insertion.trim().split('\n')[0])) return content; // Avoid duplicate
  return content.replace(/(PrimaryKey:\s*string;\n)/, `$1\n${insertion}`);
}

function updateFile(fileName, columnsStr) {
  const filePath = path.join(entitiesDir, fileName);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = insertAfterPrimaryKey(content, columnsStr);
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

// Department
updateFile('Department.entity.ts', `
  @Column({ type: 'uuid', nullable: true })
  managerId: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;
`);

// Employee
updateFile('Employee.entity.ts', `
  @Column({ type: 'varchar', length: 255, nullable: true })
  fullName: string;

  @Column({ type: 'uuid', nullable: true })
  positionId: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ type: 'date', nullable: true })
  joinDate: Date;
`);

// Product
updateFile('Product.entity.ts', `
  @Column({ type: 'uuid', nullable: true })
  categoryId: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  price: number;

  @Column({ type: 'text', nullable: true })
  description: string;
`);

// Period
updateFile('Period.entity.ts', `
  @Column({ type: 'datetime', nullable: true })
  startDate: Date;
`);

// BudgetPeriod
updateFile('BudgetPeriod.entity.ts', `
  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  allocatedAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  usedAmount: number;
`);

// BudgetTransfer
updateFile('BudgetTransfer.entity.ts', `
  @Column({ type: 'varchar', length: 50, nullable: true })
  transferCode: string;

  @Column({ type: 'uuid', nullable: true })
  fromBudgetPeriodId: string;

  @Column({ type: 'uuid', nullable: true })
  toBudgetPeriodId: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  amount: number;
`);

// Request
updateFile('Request.entity.ts', `
  @Column({ type: 'varchar', length: 50, nullable: true })
  requestCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string;

  @Column({ type: 'uuid', nullable: true })
  budgetId: string;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  totalAmount: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string;
`);

// Advance
updateFile('Advance.entity.ts', `
  @Column({ type: 'varchar', length: 50, nullable: true })
  advanceCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string;

  @Column({ type: 'uuid', nullable: true })
  employeeId: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  amount: number;

  @Column({ type: 'date', nullable: true })
  expectedClearanceDate: Date;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string;
`);

// Payment
updateFile('Payment.entity.ts', `
  @Column({ type: 'varchar', length: 50, nullable: true })
  paymentCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  amount: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  paymentMethod: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  bankAccount: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  bankName: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string;
`);

console.log("Entities comprehensively fixed with missing columns!");
