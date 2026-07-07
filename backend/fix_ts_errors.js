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

// 1. budget.service.ts
replaceFileContent('src/modules/budget/services/budget.service.ts', (content) => {
  let c = content.replace(/\{ id \}/g, "{ PrimaryKey: id }");
  c = c.replace(/id: Not\(id\)/g, "PrimaryKey: Not(id)");
  c = c.replace(/\.id/g, ".PrimaryKey");
  return c;
});

// 2. excel.service.ts
replaceFileContent('src/modules/excel/excel.service.ts', (content) => {
  return content.replace(/\.id/g, ".PrimaryKey");
});

// 3. org.service.ts
replaceFileContent('src/modules/org/org.service.ts', (content) => {
  return content.replace(/ParentDepartmentId/g, "ParentDepartmentID");
});

// 4. transaction.service.ts
replaceFileContent('src/modules/transaction/services/transaction.service.ts', (content) => {
  return content.replace(/CreationTimestamp/g, "CreatedAt");
});

// 5. approval-inbox.service.ts
replaceFileContent('src/modules/workflow/services/approval-inbox.service.ts', (content) => {
  return content.replace(/CreationTimestamp/g, "CreatedAt");
});

// 6. test-race-condition.ts
replaceFileContent('src/test-race-condition.ts', (content) => {
  let c = content.replace(/\.id/g, ".PrimaryKey");
  c = c.replace(/\{ id:/g, "{ PrimaryKey:");
  return c;
});
