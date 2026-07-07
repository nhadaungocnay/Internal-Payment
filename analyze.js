const { execSync } = require('child_process');

try {
  execSync('npx gitnexus analyze', { stdio: 'inherit' });
  console.log('Done');
} catch (error) {
  process.exit(1);
}
