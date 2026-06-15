const { exec } = require('child_process');

const server = exec('node dist/main.js', { cwd: './backend' });

server.stdout.on('data', data => {
  console.log(data);
  if (data.includes('running on')) {
    console.log('Server is up, sending sandbox execution request...');
    const payload = JSON.stringify({
      sourceCode: "if (ticket.amount > 500) { return false; } return true;",
      contextData: { ticket: { amount: 600 } }
    });
    exec(`curl -X POST http://localhost:3000/sandbox/execute -H "Content-Type: application/json" -d '${payload}'`, (err, stdout, stderr) => {
        console.log("CURL Sandbox Response:");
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
