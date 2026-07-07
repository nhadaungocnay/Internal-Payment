const axios = require('axios');
axios.post('http://localhost:3002/v1/auth/login', { username: 'admin', password: 'password123' })
  .then(res => {
    const token = res.data.accessToken;
    return axios.get('http://localhost:3002/v1/budgets/owners', {
      headers: { Authorization: `Bearer ${token}` }
    });
  })
  .then(res => {
    console.log("BudgetOwners API Response length:", res.data.length);
    console.log("BudgetOwners API Response:", JSON.stringify(res.data, null, 2));
  })
  .catch(e => console.error(e.response ? e.response.data : e.message));
