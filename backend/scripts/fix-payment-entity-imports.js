const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Find all files in backend/src and backend/test
const findFiles = (dir) => {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(findFiles(file));
    } else if (file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
};

const allFiles = [...findFiles('backend/src'), ...findFiles('backend/test')];

const regexes = [
  { old: /advance-payment\/Payment\.entity/g, new: 'payment/Payment.entity' },
  { old: /advance-payment\/PaymentDetail\.entity/g, new: 'payment/PaymentDetail.entity' },
  { old: /advance-payment\/PaymentProfile\.entity/g, new: 'payment/PaymentProfile.entity' },
  { old: /advance-payment\/PaymentRequests\.entity/g, new: 'payment/PaymentRequests.entity' },
];

let changedCount = 0;
for (const file of allFiles) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  for (const {old, new: replacement} of regexes) {
    if (old.test(content)) {
      content = content.replace(old, replacement);
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(file, content);
    console.log(`Updated imports in ${file}`);
    changedCount++;
  }
}
console.log(`Updated ${changedCount} files.`);
