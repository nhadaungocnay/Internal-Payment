const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./backend/dev.sqlite');

db.all("SELECT id, SourceExpenseID FROM BudgetTransferDetail LIMIT 1", (err, rows) => {
  if (err) console.error(err);
  console.log("BudgetTransferDetail:", rows);
});

db.all("SELECT PrimaryKey, ExpenseName FROM Expenses LIMIT 1", (err, rows) => {
  if (err) console.error(err);
  console.log("Expenses:", rows);
});
