const fs = require('fs');
const path = require('path');

function processDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.md')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let changed = false;

      // Table names mapping (plural/snake -> singular PascalCase)
      const replacements = [
        [/\bUsers\b/g, 'User'],
        [/\bDepartments\b/g, 'Department'],
        [/\bRoles\b/g, 'Role'],
        [/\bExpenses\b/g, 'Expense'],
        [/\bProducts\b/g, 'Product'],
        [/\btransaction_type_category\b/g, 'TransactionTypeCategory'],
        [/\btransaction_link\b/g, 'TransactionLink'],
        [/\bworkflow_history\b/g, 'WorkflowHistory'],
        [/\bworkflow_status_transition\b/g, 'WorkflowStatusTransition'],
        [/\bworkflow_status\b/g, 'WorkflowStatus'],
        [/\bworkflow_script_registry\b/g, 'WorkflowScriptRegistry'],
        [/\bworkflow_property_dictionary\b/g, 'WorkflowPropertyDictionary'],
        [/\bCreationTimestamp\b/g, 'CreatedAt'],
        [/\bCreatedDate\b/g, 'CreatedAt']
      ];

      for (const [regex, replacement] of replacements) {
        if (regex.test(content)) {
          content = content.replace(regex, replacement);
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

processDir(path.join(__dirname, '..', 'InternalPaymentSystem'));
processDir(path.join(__dirname, '..', '_workspace'));
