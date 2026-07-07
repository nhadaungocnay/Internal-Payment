const fs = require('fs');

const data = JSON.parse(fs.readFileSync('Docs/Budget_v2.1.ndm2', 'utf-8'));
const schemas = data.server.catalogs[0].schemas;

let markdown = `# Detailed Database Schema\n`;

schemas.forEach(schema => {
    markdown += `\n## Schema: ${schema.name}\n`;
    schema.tables.forEach(table => {
        markdown += `\n### Table: ${table.name}\n`;
        if (table.comment) {
            markdown += `${table.comment}\n`;
        }
        markdown += `\n| Column Name | Type | Nullable | Comment |\n`;
        markdown += `| --- | --- | --- | --- |\n`;
        table.fields.forEach(field => {
            let typeStr = field.type;
            if (field.size && field.size > 0 && field.type !== 'uniqueidentifier' && field.type !== 'int' && field.type !== 'date' && field.type !== 'datetime' && field.type !== 'bit') {
                typeStr += `(${field.size})`;
            }
            if (field.type === 'nvarchar' && field.size === -1) {
                typeStr += `(max)`;
            }
            if (field.type === 'decimal' && field.size && field.scale) {
                typeStr += `(${field.size},${field.scale})`;
            }
            
            // Temporary simple mappings because exact ndm2 to sql type string mapping can be complex,
            // but the previous markdown just had basic types.
            if (field.type === 'decimal' && !field.scale) {
               // The previous file often just said decimal(18)
               if(field.size) typeStr = `decimal(${field.size})`;
            }

            markdown += `| ${field.name} | ${typeStr} | ${field.isNullable} | ${field.comment || ''} |\n`;
        });
    });
});

fs.writeFileSync('Docs/DatabaseModel/databaseschema.md', markdown, 'utf-8');
console.log('Successfully generated Docs/DatabaseModel/databaseschema.md');
