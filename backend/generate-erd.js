const fs = require('fs');
const path = require('path');
const glob = require('glob');

function getEntities() {
  const files = glob.sync('src/entities/**/*.ts');
  const entities = [];
  const relationships = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const classNameMatch = content.match(/export class (\w+) (?:extends BaseEntity )?{/);
    if (!classNameMatch) continue;
    const className = classNameMatch[1];
    const properties = [];

    // Simple matching for columns
    const lines = content.split('\n');
    let isColumn = false;
    let colType = 'string';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('@Column') || line.includes('@PrimaryGeneratedColumn')) {
         isColumn = true;
         if (line.includes('type: \'uuid\'') || line.includes("'uuid'")) {
           colType = 'uuid';
         } else if (line.includes('type: \'decimal\'')) {
           colType = 'decimal';
         } else if (line.includes('type: \'boolean\'')) {
           colType = 'boolean';
         } else if (line.includes('type: \'int\'')) {
           colType = 'int';
         } else if (line.includes('type: \'text\'')) {
           colType = 'text';
         } else {
           colType = 'varchar';
         }
         continue;
      }
      
      if (isColumn && line.match(/^\s+(\w+)(?:\?)?:\s+([\w\[\]]+);/)) {
         const match = line.match(/^\s+(\w+)(?:\?)?:\s+([\w\[\]]+);/);
         properties.push({ name: match[1], type: colType });
         isColumn = false;
      }
      
      // Relations
      if (line.includes('@ManyToOne') || line.includes('@OneToOne') || line.includes('@OneToMany') || line.includes('@ManyToMany')) {
         const relTypeMatch = line.match(/@(\w+)\(\(\) => (\w+)/);
         if (relTypeMatch) {
            const relType = relTypeMatch[1];
            const target = relTypeMatch[2];
            let relMermaid = '||--o|';
            if (relType === 'OneToMany') relMermaid = '||--o{';
            if (relType === 'ManyToMany') relMermaid = '}o--o{';
            if (relType === 'OneToOne') relMermaid = '||--||';
            
            relationships.push({
               source: className,
               target: target,
               type: relMermaid,
            });
         }
      }
    }
    
    // Add BaseEntity properties
    if (content.includes('extends BaseEntity')) {
      properties.unshift({ name: 'id', type: 'uuid' });
      properties.push({ name: 'CreatedAt', type: 'timestamp' });
      properties.push({ name: 'UpdatedAt', type: 'timestamp' });
      properties.push({ name: 'CreatedBy', type: 'uuid' });
      properties.push({ name: 'UpdatedBy', type: 'uuid' });
    }
    
    entities.push({ name: className, properties });
  }

  let mermaid = 'erDiagram\n';
  
  for (const entity of entities) {
    mermaid += `  ${entity.name} {\n`;
    for (const prop of entity.properties) {
      mermaid += `    ${prop.type} ${prop.name}\n`;
    }
    mermaid += `  }\n\n`;
  }
  
  // Deduplicate relationships
  const uniqueRels = new Set();
  for (const rel of relationships) {
    const str = `  ${rel.source} ${rel.type} ${rel.target} : "has"`;
    if (!uniqueRels.has(str)) {
      uniqueRels.add(str);
      mermaid += str + '\n';
    }
  }

  fs.writeFileSync('../_workspace/Architecture/03_db_schema.md', '```mermaid\n' + mermaid + '```\n');
  console.log('Generated ER diagram.');
}

getEntities();
