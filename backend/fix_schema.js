const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else if (file.endsWith('.entity.ts')) {
      results.push(file);
    }
  });
  return results;
}

const entityFiles = walk(path.join(__dirname, 'src/entities/budget'));

entityFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  // Pattern: @Column() \n SomethingID: string;
  // Note: some have { nullable: true } or { name: '...' }
  
  // Using a regex to find all @Column(...) before an ID string field
  const regex = /@Column\((.*?)\)\s*\n\s*([a-zA-Z0-9_]+ID):\s*string;/g;
  content = content.replace(regex, (match, p1, p2) => {
    // If it already has type: 'uuid', skip
    if (p1.includes("type: 'uuid'") || p1.includes('type: "uuid"')) {
      return match;
    }
    changed = true;
    
    // We need to inject `type: 'uuid'` into the Column args
    let newArgs = p1.trim();
    if (!newArgs) {
      newArgs = "{ type: 'uuid' }";
    } else {
      // It's something like `{ nullable: true }` or `{ name: 'foo' }`
      // Just strip the braces and add type: 'uuid'
      newArgs = newArgs.replace(/^{/, '').replace(/}$/, '').trim();
      newArgs = `{ type: 'uuid'${newArgs.length > 0 ? ', ' + newArgs : ''} }`;
    }
    
    return `@Column(${newArgs})\n  ${p2}: string;`;
  });

  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
  }
});
