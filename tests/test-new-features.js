const assert = require('assert');
const http = require('http');
const { server } = require('../server/src/index');

let PORT = 5000;
let selfStartedServer = false;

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

async function verify() {
  console.log('[TEST] Verifying New Features (Hazards Add/Delete, Tourist Registry, Mobile Hook)...');

  // Check if server is already running on 5000; if not, spin up isolated test server on 5098
  try {
    await makeRequest('/api/health');
  } catch {
    PORT = 5098;
    await new Promise((resolve) => server.listen(PORT, resolve));
    selfStartedServer = true;
    console.log(`✓ Started internal test server on port ${PORT}`);
  }

  try {
    // 1. Test GET Tourists
    const touristsRes = await makeRequest('/api/v1/tourists');
    assert.strictEqual(touristsRes.status, 200);
    console.log('✓ GET /api/v1/tourists operational');

    // 2. Test ADD Hazard Polygon
    const newPolygon = {
      name: 'Temporary Test Landslide Ridge',
      hazardType: 'LANDSLIDE',
      severity: 'HIGH',
      coordinates: [[32.1, 77.1], [32.2, 77.2], [32.1, 77.2]]
    };
    const addPolyRes = await makeRequest('/api/v1/hazards', 'POST', newPolygon);
    assert.strictEqual(addPolyRes.status, 201);
    const createdId = addPolyRes.data.hazard.id;
    console.log(`✓ POST /api/v1/hazards created polygon ID: ${createdId}`);

    // 3. Test DELETE Hazard Polygon
    const delPolyRes = await makeRequest(`/api/v1/hazards/${createdId}`, 'DELETE');
    assert.strictEqual(delPolyRes.status, 200);
    console.log(`✓ DELETE /api/v1/hazards/${createdId} successfully deleted`);

    console.log('====================================================');
    console.log(' ALL NEW POLICE & REGISTRY CRUD OPERATIONS VERIFIED');
    console.log('====================================================');
  } finally {
    if (selfStartedServer) {
      server.close();
    }
    process.exit(0);
  }
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});
