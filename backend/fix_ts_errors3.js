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

// budget-change.service.ts
replaceFileContent('src/modules/budget/services/budget-change.service.ts', (c) => {
  let text = c.replace(/CreatedDate/g, "CreatedAt");
  text = text.replace(/\{ id \}/g, "{ PrimaryKey: id }");
  return text;
});

// budget-owner.service.ts
replaceFileContent('src/modules/budget/services/budget-owner.service.ts', (c) => {
  return c.replace(/\{ id \}/g, "{ PrimaryKey: id }");
});
