const fs = require('fs');
const path = require('path');

const filesToFix = [
  'frontend/src/app/(modules)/product/categories/page.tsx',
  'frontend/src/app/(modules)/product/items/page.tsx',
  'frontend/src/app/(modules)/product/product-units/page.tsx',
  'frontend/src/app/(modules)/product/subcategories/page.tsx',
  'frontend/src/app/(modules)/product/units/page.tsx',
  'frontend/src/app/(modules)/workflow/status/page.tsx'
];

for (const relPath of filesToFix) {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(absPath)) continue;

  let content = fs.readFileSync(absPath, 'utf8');

  // Remove the duplicate loading state
  content = content.replace(/const\s+\[loading,\s*setLoading\]\s*=\s*useState\(false\);\s*\n?/g, '');
  
  // Remove the duplicate total state
  content = content.replace(/const\s+\[total,\s*setTotal\]\s*=\s*useState\(0\);\s*\n?/g, '');

  // Wait, in workflow/status/page.tsx it had this line:
  // }const [categories, setCategories] = useState<any[]>([]);
  content = content.replace(/\}const \[categories/g, '}\n  const [categories');

  // Check if setLoading is still used somewhere else in the file and replace it with nothing if it's just setLoading(false)
  content = content.replace(/setLoading\(true\);/g, '');
  content = content.replace(/setLoading\(false\);/g, '');

  fs.writeFileSync(absPath, content, 'utf8');
  console.log('Fixed loading in:', relPath);
}
