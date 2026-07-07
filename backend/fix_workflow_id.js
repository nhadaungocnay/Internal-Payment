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
      
      const newContent = content.replace(/@PrimaryGeneratedColumn\('uuid', \{ name: 'PrimaryKey' \}\)\s+id: string;/g, "@PrimaryGeneratedColumn('uuid', { name: 'PrimaryKey' })\n  PrimaryKey: string;");
      
      if (newContent !== content) {
        fs.writeFileSync(fullPath, newContent);
        console.log(`Updated PrimaryKey in ${fullPath}`);
      }
    }
  }
}

processDir(path.join(__dirname, 'src', 'entities', 'transaction'));
processDir(path.join(__dirname, 'src', 'entities', 'workflow'));
