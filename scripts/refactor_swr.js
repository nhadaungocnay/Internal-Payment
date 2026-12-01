const fs = require('fs');
const path = require('path');

const filesToRefactor = [
  'frontend/src/app/(modules)/budget/period/page.tsx',
  'frontend/src/app/(modules)/budget/departments/page.tsx',
  'frontend/src/app/(modules)/budget/transfers/page.tsx',
  'frontend/src/app/(modules)/budget/transactions/page.tsx',
  'frontend/src/app/(modules)/budget/list/page.tsx',
  'frontend/src/app/(modules)/budget/owners/page.tsx',
  'frontend/src/app/(modules)/budget/allocation/page.tsx',
  'frontend/src/app/(modules)/budget/approval-tree/page.tsx',
  
  'frontend/src/app/(modules)/product/subcategories/page.tsx',
  'frontend/src/app/(modules)/product/product-units/page.tsx',
  'frontend/src/app/(modules)/product/units/page.tsx',
  'frontend/src/app/(modules)/product/items/page.tsx',
  'frontend/src/app/(modules)/product/categories/page.tsx',
  
  'frontend/src/app/(modules)/workflow/status/page.tsx',
  'frontend/src/app/(modules)/workflow/list/page.tsx',
  'frontend/src/app/(modules)/workflow/categories/page.tsx',
  
  'frontend/src/app/(modules)/request/page.tsx',
  'frontend/src/app/(modules)/advance-payment/payment/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/page.tsx'
];

for (const relPath of filesToRefactor) {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(absPath)) continue;

  let content = fs.readFileSync(absPath, 'utf8');

  // Skip if already has useSWR
  if (content.includes('useSWR')) continue;

  const fetchMatch = content.match(/const\s+(fetch[A-Za-z0-9_]+)\s*=\s*async\s*\(\s*(?:params\s*=\s*filterParams)?\s*\)\s*=>\s*\{[\s\S]*?api\.get\(\s*['"`]([^'"`]+)['"`]\s*(?:,\s*\{[^}]*\}\s*)?\)[\s\S]*?set([A-Za-z0-9_]+)\(\s*res\.data(?:\|\s*\[\])?\s*\)/);
  
  if (fetchMatch) {
    const fetchFuncName = fetchMatch[1];
    const url = fetchMatch[2];
    const stateSetter = fetchMatch[3];
    const stateName = stateSetter.charAt(0).toLowerCase() + stateSetter.slice(1);

    // Add imports
    const importSWR = "import useSWR from 'swr';\nimport { fetcher } from '@/lib/swr-fetcher';\n";
    content = content.replace(/(import api from '@\/lib\/axios';\s*)/, `$1${importSWR}`);

    // Replace useStates
    const stateRegex = new RegExp(`const\\s*\\[${stateName},\\s*set${stateSetter}\\]\\s*=\\s*useState<any\\[\\]>\\(\\[\\]\\);\\s*\\n?\\s*const\\s*\\[loading,\\s*setLoading\\]\\s*=\\s*useState\\(false\\);`);
    
    const replacement = `const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: ${stateName} = [], error, isLoading: loading, mutate: ${fetchFuncName} } = useSWR<any[]>(
    \`${url}?\${qs}\`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }`;

    content = content.replace(stateRegex, replacement);

    // If replacement succeeded, remove the fetch function
    if (content.includes(replacement)) {
      // Remove the fetch function
      const fetchFuncRegex = new RegExp(`const\\s+${fetchFuncName}\\s*=\\s*async\\s*\\([\\s\\S]*?\\};`, 'g');
      content = content.replace(fetchFuncRegex, '');

      // Remove the useEffect
      const useEffectRegex = new RegExp(`useEffect\\(\\s*\\(\\)\\s*=>\\s*\\{\\s*${fetchFuncName}\\(.*\\);?\\s*\\},\\s*\\[.*\\]\\s*\\);?`, 'g');
      content = content.replace(useEffectRegex, '');
      
      const useEffectInlineRegex = new RegExp(`useEffect\\(\\s*\\(\\)\\s*=>\\s*${fetchFuncName}\\(.*\\),\\s*\\[.*\\]\\s*\\);?`, 'g');
      content = content.replace(useEffectInlineRegex, '');

      fs.writeFileSync(absPath, content, 'utf8');
      console.log('Successfully refactored:', relPath);
    }
  }
}
