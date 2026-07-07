const axios = require('axios');
async function run() {
  try {
    const res = await axios.post('http://localhost:3000/api/v1/auth/login', {
      email: 'admin@system.com',
      password: 'admin'
    });
    const token = res.data.access_token;
    
    // Create dept 1
    const d1 = await axios.post('http://localhost:3000/api/v1/org/departments', {
      DepartmentCode: 'TEST1',
      DepartmentName: 'TEST 1'
    }, { headers: { Authorization: `Bearer ${token}` } });
    
    // Create dept 2
    const d2 = await axios.post('http://localhost:3000/api/v1/org/departments', {
      DepartmentCode: 'TEST2',
      DepartmentName: 'TEST 2'
    }, { headers: { Authorization: `Bearer ${token}` } });
    
    console.log("Dept 1:", d1.data.PrimaryKey);
    console.log("Dept 2:", d2.data.PrimaryKey);

    // Update dept 2 to have dept 1 as parent
    await axios.patch(`http://localhost:3000/api/v1/org/departments/${d2.data.PrimaryKey}`, {
      ParentDepartmentId: d1.data.PrimaryKey
    }, { headers: { Authorization: `Bearer ${token}` } });
    
    // Get dept 2
    const check = await axios.get(`http://localhost:3000/api/v1/org/departments`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const d2check = check.data.find(d => d.PrimaryKey === d2.data.PrimaryKey);
    console.log("D2 Parent:", d2check.ParentDepartmentId, d2check.Parent);
  } catch (err) {
    console.error(err.response?.data || err.message);
  }
}
run();
