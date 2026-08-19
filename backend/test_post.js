async function test() {
  try {
    const res = await fetch('http://localhost:3002/v1/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        TransactionTypeID: '00000000-0000-0000-0000-000000000001',
        Title: '123',
        DepartmentID: '00000000-0000-0000-0000-000000000001',
        BudgetPeriodID: '00000000-0000-0000-0000-000000000001',
        ApprovalTreeID: '00000000-0000-0000-0000-000000000001',
        Details: [
          { ProductID: '00000000-0000-0000-0000-000000000001', Price: 1000, Quantity: 12, Description: '1', Amount: 12000 }
        ],
      })
    });
    const data = await res.json();
    console.log(data);
  } catch (err) {
    console.error(err.message);
  }
}
test();
