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

// advance.service.ts
replaceFileContent('src/modules/advance-payment/services/advance.service.ts', (c) => {
  return c.replace(/txNode\.id/g, "txNode.PrimaryKey");
});

// payment.service.ts
replaceFileContent('src/modules/advance-payment/services/payment.service.ts', (c) => {
  return c.replace(/txNode\.id/g, "txNode.PrimaryKey");
});

// request.service.ts
replaceFileContent('src/modules/request/services/request.service.ts', (c) => {
  return c.replace(/txNode\.id/g, "txNode.PrimaryKey");
});

// transaction-type.controller.ts
replaceFileContent('src/modules/transaction/controllers/transaction-type.controller.ts', (c) => {
  return c.replace(/id: Not\(id\)/g, "PrimaryKey: Not(id)");
});
