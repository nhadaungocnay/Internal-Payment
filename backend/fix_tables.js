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

      // Table mapping
      const mapping = {
        'Users': 'User',
        'Roles': 'Role',
        'UserRoles': 'UserRole',
        'ModelAccess': 'ModelAccess',
        'AppMenus': 'AppMenu',
        'SystemConfigs': 'SystemConfig',
        'Attachments': 'Attachment',
        'Notifications': 'Notification',
        'AuditLogs': 'AuditLog',
        'JobSchedules': 'JobSchedule',
        'ApprovalPositions': 'ApprovalPosition',
        'ExpenseCategories': 'ExpenseCategory',
        'ProductCategories': 'ProductCategory',
        'Units': 'Unit',
        'ApprovalTrees': 'ApprovalTree',
        'ApprovalDelegations': 'ApprovalDelegation',
        'Employees': 'Employee',
        'ExpenseSubCategories': 'ExpenseSubCategory',
        'ProductSubCategories': 'ProductSubCategory',
        'ProductUnits': 'ProductUnit',
        'Products': 'Product',
        'Departments': 'Department',
        'Expenses': 'Expense',
        'transaction_type_category': 'TransactionTypeCategory',
        'transaction_link': 'TransactionLink',
        'status': 'Status',
        'workflow': 'Workflow',
        'workflow_script_registry': 'WorkflowScriptRegistry',
        'workflow_property_dictionary': 'WorkflowPropertyDictionary',
        'transaction': 'Transaction',
        'workflow_status': 'WorkflowStatus',
        'workflow_status_transition': 'WorkflowStatusTransition',
        'transaction_type': 'TransactionType',
        'workflow_history': 'WorkflowHistory'
      };

      for (const [oldName, newName] of Object.entries(mapping)) {
        const regex = new RegExp(`@Entity\\(['"\`]${oldName}['"\`]\\)`, 'g');
        if (regex.test(content)) {
          content = content.replace(regex, `@Entity('${newName}')`);
          changed = true;
        }
      }

      if (changed) {
        fs.writeFileSync(fullPath, content);
        console.log(`Updated table name in ${fullPath}`);
      }
    }
  }
}

processDir(path.join(__dirname, 'src', 'entities'));
