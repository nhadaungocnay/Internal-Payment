const fs = require('fs');
const path = require('path');

function replaceFileContent(filePath, replaceFn) {
  const fullPath = path.join(__dirname, filePath);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    const newContent = replaceFn(content);
    if (newContent !== content) {
      fs.writeFileSync(fullPath, newContent);
      console.log(`Updated ${fullPath}`);
    }
  }
}

// budget-reconcile.service.ts
replaceFileContent('src/modules/budget/services/budget-reconcile.service.ts', (c) => {
  let text = c.replace(/\.id/g, ".PrimaryKey");
  text = text.replace(/\{ id:/g, "{ PrimaryKey:");
  return text;
});

// budget-transaction.service.ts
replaceFileContent('src/modules/budget/services/budget-transaction.service.ts', (c) => {
  return c.replace(/\{ id:/g, "{ PrimaryKey:");
});

// budget-transfer.service.ts
replaceFileContent('src/modules/budget/services/budget-transfer.service.ts', (c) => {
  let text = c.replace(/CreatedDate/g, "CreatedAt");
  text = text.replace(/\{ id \}/g, "{ PrimaryKey: id }");
  return text;
});

// DTOs
replaceFileContent('src/modules/org/dto/create-department.dto.ts', (c) => {
  return c.replace(/ParentDepartmentId/g, "ParentDepartmentID");
});
replaceFileContent('src/modules/org/dto/update-department.dto.ts', (c) => {
  return c.replace(/ParentDepartmentId/g, "ParentDepartmentID");
});

// org.service.ts
replaceFileContent('src/modules/org/org.service.ts', (c) => {
  return c.replace(/dto\.ParentDepartmentId/g, "dto.ParentDepartmentID");
});
