const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        const dirPath = path.join(dir, f);
        const isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
    });
}

walkDir(path.join(__dirname, 'src/entities'), (filePath) => {
    if (filePath.endsWith('.ts')) {
        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;
        
        // Remove length: 36
        content = content.replace(/length\s*:\s*36\s*,?\s*/g, '');
        
        // Clean up empty objects or trailing commas left behind
        content = content.replace(/@Column\(\{\s*\}\)/g, '@Column()');
        content = content.replace(/@Column\(\{\s*,\s*/g, '@Column({ ');
        
        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated: ${filePath}`);
        }
    }
});
