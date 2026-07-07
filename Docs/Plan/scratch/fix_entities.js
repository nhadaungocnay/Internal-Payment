const fs = require('fs');
const path = require('path');

const entitiesDir = path.join(__dirname, '../backend/src/entities');

// 1. Fix standard columns in ALL entities
const files = fs.readdirSync(entitiesDir).filter(f => f.endsWith('.entity.ts'));
for (const file of files) {
  const filePath = path.join(entitiesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Add CreateDateColumn, UpdateDateColumn to imports if missing
  if (content.includes('CreationTimestamp') && !content.includes('CreateDateColumn')) {
    content = content.replace(/import \{ Entity, Column, PrimaryGeneratedColumn/g, "import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn");
  }

  // Replace CreationTimestamp decorator
  content = content.replace(
    /@Column\(\{\s*type:\s*'datetime'\s*\}\)\s*(?:\/\/[^\n]*)?\n\s*CreationTimestamp/g,
    "@CreateDateColumn() // Ngày tạo\n  CreationTimestamp"
  );

  // Replace ModificationTimestamp decorator
  content = content.replace(
    /@Column\(\{\s*type:\s*'datetime',\s*nullable:\s*true\s*\}\)\s*(?:\/\/[^\n]*)?\n\s*ModificationTimestamp/g,
    "@UpdateDateColumn() // Ngày sửa\n  ModificationTimestamp"
  );

  // Make CreatedBy nullable to avoid NOT NULL constraint errors since the UI isn't sending it yet
  content = content.replace(
    /@Column\(\{\s*type:\s*'varchar',\s*length:\s*255\s*\}\)\s*(?:\/\/[^\n]*)?\n\s*CreatedBy/g,
    "@Column({ type: 'varchar', length: 255, nullable: true }) // Người tạo\n  CreatedBy"
  );

  fs.writeFileSync(filePath, content, 'utf8');
}

// 2. Add missing business columns to specific entities

function insertAfterPrimaryKey(content, insertion) {
  return content.replace(/(PrimaryKey:\s*string;\n)/, `$1\n${insertion}`);
}

// ExpenseCategory
let ecPath = path.join(entitiesDir, 'ExpenseCategory.entity.ts');
if (fs.existsSync(ecPath)) {
  let ecContent = fs.readFileSync(ecPath, 'utf8');
  if (!ecContent.includes('categoryCode')) {
    ecContent = insertAfterPrimaryKey(ecContent, `  @Column({ type: 'varchar', length: 50, nullable: true })\n  categoryCode: string;\n\n  @Column({ type: 'varchar', length: 255, nullable: true })\n  categoryName: string;\n`);
    fs.writeFileSync(ecPath, ecContent, 'utf8');
  }
}

// ExpenseSubCategory
let escPath = path.join(entitiesDir, 'ExpenseSubCategory.entity.ts');
if (fs.existsSync(escPath)) {
  let escContent = fs.readFileSync(escPath, 'utf8');
  if (!escContent.includes('subCategoryCode')) {
    escContent = insertAfterPrimaryKey(escContent, `  @Column({ type: 'varchar', length: 50, nullable: true })\n  subCategoryCode: string;\n\n  @Column({ type: 'varchar', length: 255, nullable: true })\n  subCategoryName: string;\n`);
    fs.writeFileSync(escPath, escContent, 'utf8');
  }
}

// ProdcutCategory
let pcPath = path.join(entitiesDir, 'ProdcutCategory.entity.ts');
if (fs.existsSync(pcPath)) {
  let pcContent = fs.readFileSync(pcPath, 'utf8');
  if (!pcContent.includes('categoryCode')) {
    pcContent = insertAfterPrimaryKey(pcContent, `  @Column({ type: 'varchar', length: 50, nullable: true })\n  categoryCode: string;\n\n  @Column({ type: 'varchar', length: 255, nullable: true })\n  categoryName: string;\n\n  @Column({ type: 'boolean', default: true })\n  isActive: boolean;\n`);
    fs.writeFileSync(pcPath, pcContent, 'utf8');
  }
}

// ProductSubCategory
let pscPath = path.join(entitiesDir, 'ProductSubCategory.entity.ts');
if (fs.existsSync(pscPath)) {
  let pscContent = fs.readFileSync(pscPath, 'utf8');
  if (!pscContent.includes('subCategoryCode')) {
    pscContent = insertAfterPrimaryKey(pscContent, `  @Column({ type: 'varchar', length: 50, nullable: true })\n  subCategoryCode: string;\n\n  @Column({ type: 'varchar', length: 255, nullable: true })\n  subCategoryName: string;\n`);
    fs.writeFileSync(pscPath, pscContent, 'utf8');
  }
}

console.log("Entities fixed successfully.");
