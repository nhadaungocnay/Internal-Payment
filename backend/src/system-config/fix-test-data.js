const fs = require('fs');

const path = 'backend/src/system-config/test-data.service.ts';
let content = fs.readFileSync(path, 'utf8');

// 1. Fix treeNodes
// Find: const treeNodes = JSON.stringify({ ... });
content = content.replace(
  /const treeNodes = JSON\.stringify\(([\s\S]*?)\);\n/,
  'const treeNodes = $1;\n',
);

// Find: Nodes: `${treeNodes}`
content = content.replace(/Nodes: `\$\{treeNodes\}`/g, 'Nodes: treeNodes');

// 2. Fix PropertiesJSON: '{}'
content = content.replace(/PropertiesJSON: '{}'/g, 'PropertiesJSON: {}');

// 3. Fix PropertiesJSON: '{"ui":...}'
// Use a regex to match PropertiesJSON: '...' where ... is a JSON string.
// We can find all single-quoted JSON strings inside PropertiesJSON and replace them.
const propRegex = /PropertiesJSON:\s*'(\{(?:[^'\\]|\\.)*\})'/g;
content = content.replace(propRegex, (match, jsonString) => {
  // It's already valid JSON inside the string, so we just remove the single quotes around it.
  // We need to unescape any escaped characters if there were any, but mostly it's just raw JSON inside single quotes.
  return `PropertiesJSON: ${jsonString}`;
});

// 4. Update ApprovalTree mock data to include varied structures
// We will replace the single tree insert with multiple trees
const approvalTreeInsertRegex =
  /await queryRunner\.manager\.insert\('ApprovalTree', \[[\s\S]*?\}\,\n\s*\]\);/;
const replacementInsert = `await queryRunner.manager.insert('ApprovalTree', [
        {
          id: \`\${treeStandard}\`,
          TreeName: 'Cây phê duyệt Tiêu chuẩn (2 Bước)',
          Nodes: treeNodes,
          Active: true,
          Description: 'Trưởng phòng -> CFO',
          ApprovalType: 'ORG',
          IsTemplate: false,
        },
        {
          id: 't0000000-0000-0000-0000-000000000001',
          TreeName: 'Mẫu: Cây Phê Duyệt Đồng Thuận (VOTE)',
          Nodes: { nodes: [] },
          Active: true,
          Description: 'Cây mẫu dùng để biểu quyết 100%',
          ApprovalType: 'VOTE',
          IsTemplate: true,
        },
        {
          id: 't0000000-0000-0000-0000-000000000002',
          TreeName: 'Mẫu: Bất kỳ ai duyệt cũng được (ANY)',
          Nodes: { nodes: [] },
          Active: true,
          Description: 'Cây mẫu linh hoạt',
          ApprovalType: 'ANY',
          IsTemplate: true,
        },
      ]);`;

content = content.replace(approvalTreeInsertRegex, replacementInsert);

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully fixed test-data.service.ts');
