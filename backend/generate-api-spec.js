const fs = require('fs');
const glob = require('glob');

function getAPIs() {
  const files = glob.sync('src/modules/**/*.controller.ts');
  let md = '# 2. API Specification\n\n';
  md += '| Module | Controller | Method | Endpoint | Description |\n';
  md += '|---|---|---|---|---|\n';

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const moduleName = file.split('/')[2];
    const controllerMatch = content.match(/@Controller\('([^']+)'\)/);
    const basePath = controllerMatch ? controllerMatch[1] : '';
    const controllerClassMatch = content.match(/export class (\w+)/);
    const controllerName = controllerClassMatch ? controllerClassMatch[1] : '';

    const methodRegex = /@(Get|Post|Put|Delete|Patch)\((?:'([^']*)')?\)/g;
    let methodMatch;
    
    while ((methodMatch = methodRegex.exec(content)) !== null) {
      const httpMethod = methodMatch[1].toUpperCase();
      const subPath = methodMatch[2] || '';
      const fullPath = ('/' + basePath + (subPath ? '/' + subPath : '')).replace(/\/\//g, '/');
      md += `| ${moduleName} | ${controllerName} | **${httpMethod}** | \`${fullPath}\` | |\n`;
    }
  }

  fs.writeFileSync('../_workspace/Architecture/02_api_spec.md', md);
  console.log('Generated API Spec.');
}

getAPIs();
