const assert = require('assert');
const CryptoService = require('../server/src/services/cryptoService');
const SMSParser = require('../server/src/services/smsParser');
const GeofenceService = require('../server/src/services/geofenceService');
const db = require('../server/src/db/database');

console.log('[TEST] Starting RakshaSetu Core Engine Verification...');

// 1. Test DID Generation
const did1 = CryptoService.generateDID({
  fullName: 'Abhishek Mishra',
  docType: 'AADHAAR',
  docNumber: '1234-5678-9012',
  birthYear: 2002,
  bloodGroup: 'O+'
});
assert.strictEqual(did1.length, 64, 'DID must be 64-char hex string');
const did2 = CryptoService.generateDID({
  fullName: 'Abhishek Mishra',
  docType: 'AADHAAR',
  docNumber: '1234-5678-9012',
  birthYear: 2002,
  bloodGroup: 'O+'
});
assert.strictEqual(did1, did2, 'DID must be deterministic');
console.log('✓ Deterministic SHA-256 DID verified');

// 2. Test Cryptographic Signature
const payload = { did: did1.substring(0, 16), name: 'Abhishek', bg: 'O+' };
const sig = CryptoService.signPayload(payload);
assert.strictEqual(CryptoService.verifySignature(payload, sig), true, 'Signature must be valid');
assert.strictEqual(CryptoService.verifySignature(payload, 'deadbeef'), false, 'Corrupted signature must fail');
console.log('✓ HMAC-SHA256 Payload Signature verified');

// 3. Test Audit Ledger Hash Chaining
const chain = db.getAuditLedger();
assert.ok(chain.length >= 1, 'Genesis block must exist');
assert.strictEqual(CryptoService.verifyLedgerIntegrity(chain), true, 'Genesis chain must be valid');
console.log('✓ Cryptographic Audit Ledger Genesis & Integrity verified');

// 4. Test Compact SMS 160-char Parser
const encodedSMS = SMSParser.encode({
  didShort: '8f9b2c1a',
  latitude: 32.3715,
  longitude: 77.2450,
  triggerType: 'FALL',
  batteryLevel: 45,
  bloodGroup: 'O+',
  emergencyPhone: '+919876543210'
});
assert.ok(encodedSMS.length < 160, 'SMS must fit under 160 chars');
const decodedSMS = SMSParser.decode(encodedSMS);
assert.strictEqual(decodedSMS.didShort, '8f9b2c1a');
assert.strictEqual(decodedSMS.triggerType, 'FALL_DETECTED');
assert.strictEqual(decodedSMS.batteryLevel, 45);
assert.strictEqual(decodedSMS.bloodGroup, 'O+');
console.log(`✓ Compact 160-char SMS Format verified (Length: ${encodedSMS.length} chars)`);

// 5. Test Ray-Casting Geofence Algorithm
const testPolygon = [
  [10.0, 10.0],
  [10.0, 20.0],
  [20.0, 20.0],
  [20.0, 10.0]
];
assert.strictEqual(GeofenceService.isPointInPolygon({ latitude: 15.0, longitude: 15.0 }, testPolygon), true, 'Inside point should match');
assert.strictEqual(GeofenceService.isPointInPolygon({ latitude: 5.0, longitude: 5.0 }, testPolygon), false, 'Outside point should not match');
console.log('✓ Ray-Casting Point-in-Polygon (PIP) Algorithm verified');

console.log('======================================================');
console.log(' ALL CORE BACKEND & CRYPTOGRAPHIC TESTS PASSED (100%)');
console.log('======================================================');
process.exit(0);

