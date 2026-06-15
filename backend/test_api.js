const { exec } = require('child_process');

const server = exec('node dist/main.js', { cwd: './backend' });

server.stdout.on('data', data => {
  console.log(data);
  if (data.includes('running on')) {
    console.log('Server is up, sending curl request...');
    exec('curl -X POST http://localhost:3000/master-data/departments -H "Content-Type: application/json" -d \'{"DepartmentCode": "IT", "DepartmentName": "Information Technology"}\'', (err, stdout, stderr) => {
        console.log("CURL Response:");
        console.log(stdout);
        console.log("Shutting down server...");
        server.kill();
        process.exit(0);
    });
  }
});

setTimeout(() => {
    console.log('Timeout. Shutting down...');
    server.kill();
    process.exit(0);
}, 10000);
