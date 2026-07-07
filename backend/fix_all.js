const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.entity.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let changed = false;

      // referencedColumnName: 'id' -> 'PrimaryKey'
      const newContent1 = content.replace(/referencedColumnName: 'id'/g, "referencedColumnName: 'PrimaryKey'");
      if (newContent1 !== content) {
        content = newContent1;
        changed = true;
      }

      // Department.entity.ts
      if (file === 'Department.entity.ts') {
        const newContent2 = content.replace(/ParentDepartmentId/g, "ParentDepartmentID");
        if (newContent2 !== content) {
          content = newContent2;
          changed = true;
        }
      }

      // CreationTimestamp -> CreatedAt
      if (file === 'Transaction.entity.ts' || file === 'WorkflowHistory.entity.ts') {
        const newContent3 = content.replace(/CreationTimestamp/g, "CreatedAt");
        if (newContent3 !== content) {
          content = newContent3;
          changed = true;
        }
      }

      // CreatedDate -> CreatedAt
      if (file === 'BudgetTransfer.entity.ts' || file === 'BudgetChange.entity.ts') {
        const newContent4 = content.replace(/CreatedDate/g, "CreatedAt");
        if (newContent4 !== content) {
          content = newContent4;
          changed = true;
        }
      }

      if (changed) {
        fs.writeFileSync(fullPath, content);
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

processDir(path.join(__dirname, 'src', 'entities'));
