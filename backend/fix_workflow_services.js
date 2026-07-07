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

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      replaceFileContent(path.relative(__dirname, fullPath), (c) => {
        let text = c.replace(/\.id/g, ".PrimaryKey");
        text = text.replace(/\{ id:/g, "{ PrimaryKey:");
        text = text.replace(/\{ id \}/g, "{ PrimaryKey: id }");
        return text;
      });
    }
  }
}

processDir(path.join(__dirname, 'src', 'modules', 'workflow'));
processDir(path.join(__dirname, 'src', 'modules', 'transaction'));
