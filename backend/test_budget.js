const { DataSource } = require('typeorm');
const sqlite3 = require('sqlite3').verbose();
const { exec } = require('child_process');

// Generate UUID
const crypto = require('crypto');
const budgetPeriodId = crypto.randomUUID();

const db = new sqlite3.Database('./backend/dev-database.sqlite', (err) => {
  if (err) {
    console.error(err.message);
  }
  console.log('Connected to the SQLite database.');
});

// Insert dummy BudgetPeriod with 100M remaining
db.run(`INSERT INTO BudgetPeriod (PrimaryKey, CreationTimestamp, CreatedBy, BudgetAmountRemaining) VALUES (?, ?, ?, ?)`, 
  [budgetPeriodId, new Date().toISOString(), 'System', 100000000], function(err) {
    if (err) {
      return console.log(err.message);
    }
    console.log('Inserted dummy BudgetPeriod with ID:', budgetPeriodId);

    // Start server and run curl
    const server = exec('node dist/main.js', { cwd: './backend' });

    server.stdout.on('data', data => {
      console.log(data);
      if (data.includes('running on')) {
        console.log('Server is up, testing budget reservation...');
        
        // Reserve 20M
        const payload = JSON.stringify({
          budgetPeriodId: budgetPeriodId,
          referenceId: crypto.randomUUID(),
          amount: 20000000
        });

        exec(`curl -X POST http://localhost:3000/budget/reserve -H "Content-Type: application/json" -d '${payload}'`, (err, stdout, stderr) => {
            console.log("CURL Reserve Response:");
            console.log(stdout);

            console.log("\nChecking availability...");
            exec(`curl -X GET http://localhost:3000/budget/availability/${budgetPeriodId}/5000000`, (err2, stdout2) => {
                console.log("CURL Availability Response:");
                console.log(stdout2);
                console.log("\nShutting down server...");
                server.kill();
                process.exit(0);
            });
        });
      }
    });

    setTimeout(() => {
        console.log('Timeout. Shutting down...');
        server.kill();
        process.exit(0);
    }, 15000);
});

