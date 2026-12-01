const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetDir = path.resolve(__dirname, '../frontend/src/app/(modules)');

function traverseAndFix(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      traverseAndFix(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      const original = content;
      
      content = content.replace(/antd\/es\/inputnumber/g, 'antd/es/input-number');
      content = content.replace(/antd\/es\/datepicker/g, 'antd/es/date-picker');
      content = content.replace(/antd\/es\/timepicker/g, 'antd/es/time-picker');
      content = content.replace(/antd\/es\/popconfirm/g, 'antd/es/popconfirm'); // this one is ok
      
      if (content !== original) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log('Fixed imports in', fullPath);
      }
    }
  }
}

traverseAndFix(targetDir);
