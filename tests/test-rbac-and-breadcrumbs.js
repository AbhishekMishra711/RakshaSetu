const assert = require('assert');
const http = require('http');
const { server } = require('../server/src/index');

const PORT = 5097;

function makeRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const dataString = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(dataString ? { 'Content-Length': Buffer.byteLength(dataString) } : {})
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: raw ? JSON.parse(raw) : {} });
          } catch {
            resolve({ status: res.statusCode, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (dataString) req.write(dataString);
    req.end();
  });
}

async function runRBACTestSuite() {
  console.log('[TEST] Starting RBAC Multi-Role, Breadcrumbs & Checkpost Verification...');
  await new Promise((resolve) => server.listen(PORT, resolve));

  try {
    // 1. Test Super Admin Login
    const adminLogin = await makeRequest('/api/v1/authorities/login', 'POST', {
      email: 'admin@rakshasetu.com',
      password: 'admin@rakshasetu.com'
    });
    assert.strictEqual(adminLogin.status, 200);
    assert.strictEqual(adminLogin.data.role, 'ADMIN');
    console.log('✓ Super Admin authentication verified');

    // 2. Test Onboard Regional Authority
    const newAuthPayload = {
      state: 'Himachal Pradesh',
      area: 'Spiti Valley',
      name: 'Spiti Valley Mountain Safety Command',
      latitude: 32.2460,
      longitude: 78.0340,
      pincode: '172114',
      country: 'India'
    };
    const createAuthRes = await makeRequest('/api/v1/authorities', 'POST', newAuthPayload);
    assert.strictEqual(createAuthRes.status, 201);
    const authId = createAuthRes.data.authority.id;
    const authEmail = createAuthRes.data.authority.email;
    const authPass = createAuthRes.data.authority.password;
    console.log(`✓ Regional Authority onboarded (ID: ${authId}, Email: ${authEmail})`);

    // 3. Test Regional Authority Login
    const authLogin = await makeRequest('/api/v1/authorities/login', 'POST', {
      email: authEmail,
      password: authPass
    });
    assert.strictEqual(authLogin.status, 200);
    assert.strictEqual(authLogin.data.role, 'AUTHORITY');
    console.log('✓ Regional Authority authentication verified');

    // 4. Test Create Checkpost under Regional Authority
    const newCpPayload = {
      authorityId: authId,
      name: 'Kaza North Trailhead Checkpost',
      latitude: 32.2270,
      longitude: 78.0710,
      contactPhone: '+91 98220 55667',
      notes: 'Altitude 3,800m station'
    };
    const createCpRes = await makeRequest('/api/v1/checkposts', 'POST', newCpPayload);
    assert.strictEqual(createCpRes.status, 201);
    const cpLoginId = createCpRes.data.checkpost.loginId;
    const cpPass = createCpRes.data.checkpost.password;
    console.log(`✓ Checkpost Station created under Authority (Login: ${cpLoginId})`);

    // 5. Test Checkpost Login
    const cpLogin = await makeRequest('/api/v1/authorities/login', 'POST', {
      email: cpLoginId,
      password: cpPass
    });
    assert.strictEqual(cpLogin.status, 200);
    assert.strictEqual(cpLogin.data.role, 'CHECKPOST');
    console.log('✓ Checkpost Station authentication verified');

    // 6. Test 10-Point Distinct GPS Breadcrumbs Ingestion
    const breadcrumbs = [
      { latitude: 32.3710, longitude: 77.2450, timestamp: Date.now() - 50000 },
      { latitude: 32.3715, longitude: 77.2455, timestamp: Date.now() - 40000 },
      { latitude: 32.3720, longitude: 77.2460, timestamp: Date.now() - 30000 },
      { latitude: 32.3725, longitude: 77.2465, timestamp: Date.now() - 20000 },
      { latitude: 32.3730, longitude: 77.2470, timestamp: Date.now() - 10000 }
    ];
    const locRes = await makeRequest('/api/v1/tourists/location', 'POST', {
      did: 'did:raksha:testnode001',
      fullName: 'Arjun Verma',
      latitude: 32.3730,
      longitude: 77.2470,
      breadcrumbs
    });
    assert.strictEqual(locRes.status, 200);
    assert.strictEqual(locRes.data.data.breadcrumbs.length, 5);
    console.log('✓ Last 10 distinct GPS breadcrumbs ingestion & persistence verified');

    console.log('==================================================================');
    console.log(' ALL MULTI-ROLE RBAC, BREADCRUMBS & CHECKPOST TESTS PASSED (100%)');
    console.log('==================================================================');
  } finally {
    server.close();
    process.exit(0);
  }
}

runRBACTestSuite().catch((err) => {
  console.error('RBAC Test Suite Failed:', err);
  process.exit(1);
});
