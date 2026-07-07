const fs = require('fs');
const path = require('path');

const rewrites = [
  { file: 'org/employee.tsx', actionId: 'action_org_employee', targetModel: 'Employee', name: 'EmployeeManagement' },
  { file: 'org/position.tsx', actionId: 'action_org_position', targetModel: 'Position', name: 'PositionManagement' },
  { file: 'product/category.tsx', actionId: 'action_product_category', targetModel: 'ProdcutCategory', name: 'ProductCategoryManagement' },
  { file: 'product/index.tsx', actionId: 'action_product_list', targetModel: 'Product', name: 'ProductManagement' },
  { file: 'product/unit.tsx', actionId: 'action_product_unit', targetModel: 'Unit', name: 'UnitManagement' },
  { file: 'expense/category.tsx', actionId: 'action_expense_category', targetModel: 'ExpenseCategory', name: 'ExpenseCategoryManagement' },
  { file: 'budget/index.tsx', actionId: 'action_budget_list', targetModel: 'Budget', name: 'BudgetManagement' },
  { file: 'budget/transfer.tsx', actionId: 'action_budget_transfer', targetModel: 'BudgetTransfer', name: 'BudgetTransferManagement' }
];

rewrites.forEach(r => {
  const fullPath = path.join(__dirname, '../frontend/src/pages', r.file);
  const content = `import React from 'react';
import DynamicViewEngine from '${r.file.includes('/') ? '../../components/dynamic-view/DynamicViewEngine' : '../components/dynamic-view/DynamicViewEngine'}';

export default function ${r.name}() {
  return (
    <DynamicViewEngine 
      actionId="${r.actionId}" 
      targetModel="${r.targetModel}" 
    />
  );
}

${r.name}.getLayout = (page: any) => page;
`;
  
  if (fs.existsSync(fullPath)) {
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`Rewrote ${r.file}`);
  } else {
    console.log(`File not found: ${r.file}`);
  }
});
