const fs = require('fs');
const path = require('path');

const filesToRefactor = [
  'frontend/src/app/(modules)/expense/items/page.tsx',
  'frontend/src/app/(modules)/expense/subcategories/page.tsx',
  'frontend/src/app/(modules)/advance-payment/payment/[id]/page.tsx',
  'frontend/src/app/(modules)/advance-payment/payment/page.tsx',
  'frontend/src/app/(modules)/advance-payment/payment/create/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/[id]/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/create/page.tsx',
  'frontend/src/app/(modules)/workspace/approval/page.tsx',
  'frontend/src/app/(modules)/product/subcategories/page.tsx',
  'frontend/src/app/(modules)/product/product-units/page.tsx',
  'frontend/src/app/(modules)/product/units/page.tsx',
  'frontend/src/app/(modules)/product/items/page.tsx',
  'frontend/src/app/(modules)/product/categories/page.tsx',
  'frontend/src/app/(modules)/accountant/workspace/page.tsx',
  'frontend/src/app/(modules)/workflow/status/page.tsx',
  'frontend/src/app/(modules)/workflow/list/page.tsx',
  'frontend/src/app/(modules)/workflow/categories/page.tsx',
  'frontend/src/app/(modules)/request/[id]/page.tsx',
  'frontend/src/app/(modules)/request/page.tsx',
  'frontend/src/app/(modules)/request/create/page.tsx',
  'frontend/src/app/(modules)/approval/tree/page.tsx',
  'frontend/src/app/(modules)/approval/template/page.tsx',
  'frontend/src/app/(modules)/approval/delegation/page.tsx',
  'frontend/src/app/(modules)/budget/changes/[id]/page.tsx',
  'frontend/src/app/(modules)/budget/changes/page.tsx',
  'frontend/src/app/(modules)/budget/changes/create/page.tsx',
  'frontend/src/app/(modules)/budget/period/page.tsx',
  'frontend/src/app/(modules)/budget/departments/page.tsx',
  'frontend/src/app/(modules)/budget/transfers/[id]/page.tsx',
  'frontend/src/app/(modules)/budget/transfers/page.tsx',
  'frontend/src/app/(modules)/budget/transfers/create/page.tsx',
  'frontend/src/app/(modules)/budget/transactions/page.tsx',
  'frontend/src/app/(modules)/budget/list/page.tsx',
  'frontend/src/app/(modules)/budget/owners/page.tsx',
  'frontend/src/app/(modules)/budget/allocation/[id]/page.tsx',
  'frontend/src/app/(modules)/budget/allocation/page.tsx',
  'frontend/src/app/(modules)/budget/approval-tree/page.tsx'
];

for (const relPath of filesToRefactor) {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(absPath)) continue;

  let content = fs.readFileSync(absPath, 'utf8');
  let originalContent = content;

  // 1. Fix Antd Barrel Imports
  const antdRegex = /import\s+\{([^}]+)\}\s+from\s+['"]antd['"];?/g;
  content = content.replace(antdRegex, (match, components) => {
    const list = components.split(',').map(s => s.trim()).filter(Boolean);
    return list.map(c => `import ${c} from 'antd/es/${c.toLowerCase().replace(/([A-Z])/g, (g, i) => i === 0 ? g.toLowerCase() : `-${g.toLowerCase()}`)}';`).join('\n');
  });

  if (content !== originalContent) {
    fs.writeFileSync(absPath, content, 'utf8');
    console.log('Fixed barrel imports in:', relPath);
  }
}
