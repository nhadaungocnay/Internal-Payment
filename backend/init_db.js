const { exec } = require('child_process');

const child = exec('node dist/main.js', { cwd: './backend' });

child.stdout.on('data', data => {
  console.log(data);
  if (data.includes('running on')) {
    console.log('Database initialized! Shutting down...');
    child.kill();
    process.exit(0);
  }
});

child.stderr.on('data', data => {
  console.error(data);
});

setTimeout(() => {
    console.log('Timeout. Shutting down...');
    child.kill();
    process.exit(0);
}, 5000);
