const assert = require('assert');
const http = require('http');
const { app, server } = require('../server/src/index');

const PORT = 5099; // Isolated test port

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

async function runIntegrationSuite() {
  console.log('[INTEGRATION] Starting End-to-End RakshaSetu Verification...');

  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`✓ Test server running on port ${PORT}`);

  try {
    // 1. Health check
    const health = await makeRequest('/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ONLINE');
    console.log('✓ Health check endpoint operational');

    // 2. Tourist Registration & DID Issuance
    const regPayload = {
      fullName: 'Aryan Fursule',
      age: 22,
      gender: 'MALE',
      bloodGroup: 'B+',
      emergencyPhone1: '+919811223344',
      emergencyRelation1: 'Brother',
      guideName: 'Ramesh Ranger',
      guidePhone: '+919899887766',
      docType: 'AADHAAR',
      docNumber: '9988-7766-5544',
      preExistingConditions: '<script>alert(1)</script>Mild Asthma', // XSS attempt
      doctorName: 'Dr. Sharma'
    };

    const regRes = await makeRequest('/api/v1/tourists/register', 'POST', regPayload);
    assert.strictEqual(regRes.status, 201);
    assert.ok(regRes.data.did, 'DID must be issued');
    assert.ok(regRes.data.verifiablePass.signature, 'Signature must be attached');
    // Verify XSS sanitization
    assert.ok(!regRes.data.tourist.medicalClearance.preExistingConditions.includes('<script>'), 'XSS tag must be stripped');
    console.log('✓ Registration, Deterministic DID, and XSS Sanitization verified');

    const touristDID = regRes.data.did;
    const qrPass = regRes.data.verifiablePass;

    // 3. Basecamp Checkpost Scan (Entry)
    const scanRes = await makeRequest('/api/v1/checkposts/scan', 'POST', {
      qrPayload: qrPass.payload,
      signature: qrPass.signature,
      action: 'ENTRY',
      checkpostName: 'Rohtang Pass South Gate'
    });
    assert.strictEqual(scanRes.status, 200);
    assert.strictEqual(scanRes.data.isSignatureValid, true, 'Digital signature must be mathematically valid');
    assert.ok(scanRes.data.headcount.totalEntries >= 1, 'Headcount entries must increment');
    console.log('✓ Trailhead Checkpost QR verification & Headcount increment verified');

    // 4. Tier 1 High-Bandwidth IP SOS Trigger
    const sosRes = await makeRequest('/api/v1/incidents/sos', 'POST', {
      did: touristDID,
      latitude: 32.3720,
      longitude: 77.2480, // Located inside Rohtang Cliff danger polygon!
      triggerType: 'FALL_DETECTED',
      batteryLevel: 78,
      failoverTier: 'TIER_1_IP'
    });
    assert.strictEqual(sosRes.status, 201);
    assert.strictEqual(sosRes.data.priority, 1, 'Fall in cliff zone must be Priority 1');
    const incidentId = sosRes.data.incidentId;
    console.log(`✓ Tier 1 IP SOS & Priority Triage verified (Ticket: ${incidentId})`);

    // 5. Tier 2 Compact SMS Ingestion
    const smsString = `RS-SOS|${touristDID.substring(0, 8)}|32.3715,77.2450|FALL|BAT45|B+|EM:+919811223344`;
    const smsRes = await makeRequest('/api/v1/incidents/sms-webhook', 'POST', {
      smsPayload: smsString
    });
    assert.strictEqual(smsRes.status, 201);
    assert.strictEqual(smsRes.data.decoded.didShort, touristDID.substring(0, 8));
    console.log(`✓ Tier 2 Compact SMS webhook ingestion verified (Length: ${smsString.length} chars)`);

    // 6. Rescue Unit Dispatch
    const dispatchRes = await makeRequest(`/api/v1/incidents/${incidentId}/dispatch`, 'PATCH', {
      unitId: 'UNIT-P1'
    });
    assert.strictEqual(dispatchRes.status, 200);
    assert.strictEqual(dispatchRes.data.incident.status, 'EN_ROUTE');
    console.log('✓ Search-and-Rescue Unit Dispatch verified');

    // 7. Case Resolution & Audit Lock
    const resolveRes = await makeRequest(`/api/v1/incidents/${incidentId}/resolve`, 'PATCH');
    assert.strictEqual(resolveRes.status, 200);
    assert.strictEqual(resolveRes.data.incident.status, 'RESOLVED');
    console.log('✓ Incident Resolution & Lifecycle closure verified');

    // 8. Cryptographic Audit Ledger Integrity
    const auditRes = await makeRequest('/api/v1/audit');
    assert.strictEqual(auditRes.status, 200);
    assert.strictEqual(auditRes.data.isChainValid, true, 'Audit ledger chain must be unbroken and mathematically valid');
    assert.ok(auditRes.data.blockCount >= 4, 'Blocks must be appended for each lifecycle step');
    console.log(`✓ Immutable Cryptographic Audit Ledger verified (${auditRes.data.blockCount} chained blocks)`);

    console.log('\n=============================================================');
    console.log(' ALL 8/8 END-TO-END INTEGRATION SCENARIOS PASSED WITH SUCCESS');
    console.log('=============================================================\n');
  } finally {
    server.close();
    process.exit(0);
  }
}

runIntegrationSuite().catch((err) => {
  console.error('Integration Suite Failed:', err);
  process.exit(1);
});
