const fs = require('fs');
const path = require('path');

const filesToFix = [
  'frontend/src/app/(modules)/product/categories/page.tsx',
  'frontend/src/app/(modules)/product/items/page.tsx',
  'frontend/src/app/(modules)/product/product-units/page.tsx',
  'frontend/src/app/(modules)/product/subcategories/page.tsx',
  'frontend/src/app/(modules)/product/units/page.tsx',
  
  'frontend/src/app/(modules)/workflow/status/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/page.tsx'
];

for (const relPath of filesToFix) {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(absPath)) continue;

  let content = fs.readFileSync(absPath, 'utf8');
  
  // Find the block:
  // const qs = new URLSearchParams( ... ).toString();
  // const { data: ... } = useSWR( ... );
  // if (error) { ... }
  
  const blockRegex = /const qs = new URLSearchParams\([\s\S]*?if\s*\(error\)\s*\{\s*message\.error\([^}]+\);\s*\}/m;
  const blockMatch = content.match(blockRegex);
  
  if (blockMatch) {
    const blockText = blockMatch[0];
    content = content.replace(blockText, '');
    
    // Find the declaration of filterParams
    const filterParamsRegex = /const\s*\[filterParams,\s*setFilterParams\]\s*=\s*useState(?:<[^>]*>)?\([^)]*\);/;
    const filterParamsMatch = content.match(filterParamsRegex);
    
    if (filterParamsMatch) {
      const insertionPoint = content.indexOf(filterParamsMatch[0]) + filterParamsMatch[0].length;
      content = content.slice(0, insertionPoint) + '\n\n  ' + blockText + content.slice(insertionPoint);
      fs.writeFileSync(absPath, content, 'utf8');
      console.log('Fixed order in:', relPath);
    }
  }
}
