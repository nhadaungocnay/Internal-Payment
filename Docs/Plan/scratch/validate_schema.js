const fs = require('fs');
const path = require('path');
const sqlite3 = require('../../../backend/node_modules/sqlite3/lib/sqlite3').verbose();

const dbPath = path.join(__dirname, '../backend/database.sqlite');
const entitiesDir = path.join(__dirname, '../backend/src/entities');

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error(err.message);
    return;
  }
});

db.all(`SELECT targetModel, architectureXML FROM sys_ui_views WHERE architectureXML IS NOT NULL`, [], (err, rows) => {
  if (err) {
    throw err;
  }

  const discrepancies = [];

  for (const row of rows) {
    const { targetModel, architectureXML } = row;
    
    // Extract fields from XML
    const fieldRegex = /<field\s+name="([^"]+)"/g;
    let match;
    const xmlFields = [];
    while ((match = fieldRegex.exec(architectureXML)) !== null) {
      xmlFields.push(match[1]);
    }

    // Find the corresponding entity file
    const files = fs.readdirSync(entitiesDir);
    const entityFile = files.find(f => f === `${targetModel}.entity.ts` || f === `${targetModel}.ts`);
    
    if (!entityFile) {
      discrepancies.push(`Model ${targetModel}: Missing entity file!`);
      continue;
    }

    const entityContent = fs.readFileSync(path.join(entitiesDir, entityFile), 'utf8');
    
    // Check if each XML field exists as a property in the entity class
    const missingFields = [];
    for (const field of xmlFields) {
      // Look for the exact property name declaration in TypeScript: e.g., "fieldName:" or "fieldName;"
      const propRegex = new RegExp(`\\b${field}\\s*:`, 'i');
      const relationRegex = new RegExp(`\\b${field}\\b`); // Sometimes ID fields might be matched in @JoinColumn
      
      if (!propRegex.test(entityContent) && !entityContent.includes(field)) {
         missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      discrepancies.push(`Model ${targetModel} (${entityFile}): Missing columns in DB Entity -> ${missingFields.join(', ')}`);
    }
  }

  if (discrepancies.length === 0) {
    console.log("✅ All UI View fields perfectly match the Database Entities!");
  } else {
    console.log("❌ FOUND DISCREPANCIES BETWEEN UI VIEWS AND DATABASE ENTITIES:\n");
    console.log(discrepancies.join('\n'));
  }

  db.close();
});
