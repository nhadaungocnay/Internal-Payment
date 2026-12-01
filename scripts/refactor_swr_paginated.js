const fs = require('fs');
const path = require('path');

const filesToRefactor = [
  'frontend/src/app/(modules)/product/subcategories/page.tsx',
  'frontend/src/app/(modules)/product/product-units/page.tsx',
  'frontend/src/app/(modules)/product/units/page.tsx',
  'frontend/src/app/(modules)/product/items/page.tsx',
  'frontend/src/app/(modules)/product/categories/page.tsx',
  
  'frontend/src/app/(modules)/workflow/status/page.tsx',
  'frontend/src/app/(modules)/request/page.tsx',
  'frontend/src/app/(modules)/advance-payment/advance/page.tsx',
  'frontend/src/app/(modules)/accountant/workspace/page.tsx',
  'frontend/src/app/(modules)/expense/items/page.tsx',
  'frontend/src/app/(modules)/expense/subcategories/page.tsx'
];

for (const relPath of filesToRefactor) {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(absPath)) continue;

  let content = fs.readFileSync(absPath, 'utf8');

  if (content.includes('useSWR')) continue;

  const fetchMatch = content.match(/const\s+(fetch[A-Za-z0-9_]+)\s*=\s*async\s*\(\s*(?:params\s*=\s*filterParams)?\s*\)\s*=>\s*\{[\s\S]*?api\.get\(\s*['"`]([^'"`]+)['"`]\s*(?:,\s*\{[^}]*\}\s*)?\)[\s\S]*?set([A-Za-z0-9_]+)\(\s*res\.data(?:\.data)?\s*\)[\s\S]*?(?:setTotal\(\s*res\.data\.total\s*\))?/);
  
  if (fetchMatch) {
    const fetchFuncName = fetchMatch[1];
    const url = fetchMatch[2];
    const stateSetter = fetchMatch[3];
    const stateName = stateSetter.charAt(0).toLowerCase() + stateSetter.slice(1);

    const isPaginated = content.includes('setTotal(res.data.total)');

    const importSWR = "import useSWR from 'swr';\nimport { fetcher } from '@/lib/swr-fetcher';\n";
    content = content.replace(/(import api from '@\/lib\/axios';\s*)/, `$1${importSWR}`);

    const stateRegex = new RegExp(`const\\s*\\[${stateName},\\s*set${stateSetter}\\]\\s*=\\s*useState<any\\[\\]>\\(\\[\\]\\);\\s*\\n?\\s*(?:const\\s*\\[loading,\\s*setLoading\\]\\s*=\\s*useState\\(false\\);\\s*\\n?)?(?:const\\s*\\[total,\\s*setTotal\\]\\s*=\\s*useState\\(0\\);)?`);
    
    let replacement = '';
    
    if (isPaginated) {
      replacement = `
  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: res, error, isLoading: loading, mutate: ${fetchFuncName} } = useSWR<any>(
    \`${url}?\${qs}\`,
    fetcher
  );

  const ${stateName} = res?.data || [];
  const total = res?.total || 0;

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }`;
    } else {
      replacement = `
  const qs = new URLSearchParams(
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
    }

    content = content.replace(stateRegex, replacement);

    if (content.includes(replacement)) {
      const fetchFuncRegex = new RegExp(`const\\s+${fetchFuncName}\\s*=\\s*async\\s*\\([\\s\\S]*?\\};`, 'g');
      content = content.replace(fetchFuncRegex, '');

      const useEffectRegex = new RegExp(`useEffect\\(\\s*\\(\\)\\s*=>\\s*\\{\\s*${fetchFuncName}\\(.*\\);?\\s*\\},\\s*\\[.*\\]\\s*\\);?`, 'g');
      content = content.replace(useEffectRegex, '');
      
      const useEffectInlineRegex = new RegExp(`useEffect\\(\\s*\\(\\)\\s*=>\\s*${fetchFuncName}\\(.*\\),\\s*\\[.*\\]\\s*\\);?`, 'g');
      content = content.replace(useEffectInlineRegex, '');

      fs.writeFileSync(absPath, content, 'utf8');
      console.log('Successfully refactored paginated SWR:', relPath);
    }
  }
}
