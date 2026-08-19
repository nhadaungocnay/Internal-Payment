async function test() {
  try {
    const loginRes = await fetch('http://localhost:3002/v1/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: "admin", password: "password" })
    });
    const loginData = await loginRes.json();
    console.log("Login data:", loginData);
    const token = loginData.data?.access_token;

    const res = await fetch('http://localhost:3002/v1/budgets/transfers', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        Title: "Test Transfer",
        SourceBudgetPeriodID: "11111111-1111-1111-1111-111111111111",
        DestinationBudgetPeriodID: "22222222-2222-2222-2222-222222222222",
        details: [
          {
            SourceExpenseID: "33333333-3333-3333-3333-333333333333",
            DestinationExpenseID: "44444444-4444-4444-4444-444444444444",
            Amount: "1000"
          }
        ]
      })
    });
    const data = await res.json();
    console.log(data);
  } catch (err) {
    console.error(err);
  }
}
test();
