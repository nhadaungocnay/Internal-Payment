const fs = require('fs');
const path = require('path');

function getFiles(dir, files = []) {
    const fileList = fs.readdirSync(dir);
    for (const file of fileList) {
        const name = path.join(dir, file);
        if (fs.statSync(name).isDirectory()) {
            getFiles(name, files);
        } else if (name.endsWith('.entity.ts')) {
            files.push(name);
        }
    }
    return files;
}

const entitiesDir = path.join(__dirname, '../backend/src/entities');
const entityFiles = getFiles(entitiesDir);

let mermaidERD = '```mermaid\nerDiagram\n';
let relationships = '';

entityFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf-8');
    
    // Extract class name
    const classMatch = content.match(/class\s+(\w+)/);
    if (!classMatch) return;
    const className = classMatch[1];
    
    mermaidERD += `    ${className} {\n`;
    
    const lines = content.split('\n');
    let isColumn = false;
    let isRelation = false;
    let relType = '';
    let relTarget = '';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.startsWith('@PrimaryGeneratedColumn')) {
            const propMatch = lines[i+1].trim().match(/^(\w+)\s*:/);
            if (propMatch) mermaidERD += `        uuid ${propMatch[1]} PK\n`;
        }
        else if (line.startsWith('@Column')) {
            let nextLine = lines[i+1].trim();
            // Handle multi-line column decorators
            if (nextLine.startsWith('@') || nextLine === '') {
                nextLine = lines[i+2]?.trim() || '';
            }
            const propMatch = nextLine.match(/^(\w+)\s*\??\s*:\s*([A-Za-z0-9_]+)/);
            if (propMatch) {
                const type = propMatch[2] === 'number' ? 'numeric' : (propMatch[2] === 'boolean' ? 'boolean' : (propMatch[2] === 'Date' ? 'timestamp' : 'varchar'));
                mermaidERD += `        ${type} ${propMatch[1]}\n`;
            }
        }
        else if (line.startsWith('@ManyToOne') || line.startsWith('@OneToOne') || line.startsWith('@OneToMany') || line.startsWith('@ManyToMany')) {
            const relMatch = line.match(/@(\w+)\(\s*\(\)\s*=>\s*(\w+)/);
            if (relMatch) {
                relType = relMatch[1];
                relTarget = relMatch[2];
                // we usually map from ManyToOne (child -> parent)
                if (relType === 'ManyToOne') {
                    relationships += `    ${className} }o--|| ${relTarget} : "belongs to"\n`;
                } else if (relType === 'OneToOne') {
                    relationships += `    ${className} ||--|| ${relTarget} : "has one"\n`;
                } else if (relType === 'ManyToMany') {
                    // avoid duplicate relationships by only mapping one side if needed, but for now just output
                    relationships += `    ${className} }o--o{ ${relTarget} : "many to many"\n`;
                }
            }
        }
    }
    mermaidERD += `    }\n\n`;
});

mermaidERD += relationships;
mermaidERD += '```\n';

const outDir = path.join(__dirname, '../_workspace/5-Knowledge_Base/InternalPaymentSystem/Database');
if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
}

const mdContent = `# DATABASE — Tài liệu Đặc tả Nghiệp vụ (BRD)

| Thông tin | Giá trị |
|-----------|---------|
| **Hệ thống** | Thanh toán Nội bộ (Internal Payment System) |
| **Module** | Toàn bộ Database (Entity Relationship Diagram) |
| **Trạng thái** | 📋 Bản nháp tự động |

## 1. Tổng quan Sơ đồ Thực thể (ERD)

Sơ đồ dưới đây được tạo tự động bằng cách quét toàn bộ các file \`*.entity.ts\` trong source code backend. Nó bao gồm toàn bộ các bảng trong CSDL và mối quan hệ giữa chúng.

${mermaidERD}

## 2. Ghi chú
- \`}o--||\`: Quan hệ Many-to-One (Nhiều-Một)
- \`||--||\`: Quan hệ One-to-One (Một-Một)
- \`}o--o{\`: Quan hệ Many-to-Many (Nhiều-Nhiều)
`;

const outFile = path.join(outDir, 'BRD_Database.md');
fs.writeFileSync(outFile, mdContent);
console.log('ERD BRD Generated at:', outFile);
