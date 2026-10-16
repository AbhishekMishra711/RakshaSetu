const express = require('express');
const router = express.Router();
const db = require('../db/database');
const CryptoService = require('../services/cryptoService');

/**
 * POST /api/v1/tourists/register
 * Registers tourist, generates deterministic SHA-256 DID, and produces signed QR Pass payload.
 */
router.post('/register', (req, res) => {
  try {
    const {
      fullName,
      age,
      gender,
      bloodGroup,
      emergencyPhone1,
      emergencyRelation1,
      emergencyPhone2,
      guideName,
      guidePhone,
      docType = 'AADHAAR',
      docNumber = 'IN-UIDAI-VERIFIED',
      preExistingConditions,
      medicalConditions,
      allergies,
      doctorName
    } = req.body;

    const providedDID = req.body.did;

    if (!fullName) {
      return res.status(400).json({
        status: 'ERROR',
        error: 'Missing mandatory registration field (fullName).'
      });
    }

    const birthYear = new Date().getFullYear() - (parseInt(age, 10) || 22);
    const did = providedDID || CryptoService.generateDID({
      fullName,
      docType,
      docNumber,
      birthYear,
      bloodGroup: bloodGroup || 'O+'
    });

    const docHash = CryptoService.generateDID({
      fullName: 'DOC',
      docType,
      docNumber,
      birthYear: '',
      bloodGroup: ''
    });

    const effectiveConditions = preExistingConditions || medicalConditions || 'Mild Asthma (Cleared)';

    const touristRecord = {
      id: 'USR-' + did.substring(0, 8).toUpperCase(),
      did,
      fullName: fullName.trim(),
      age: parseInt(age, 10) || 22,
      gender: (gender || 'MALE').toUpperCase(),
      bloodGroup: (bloodGroup || 'O+').toUpperCase().trim(),
      emergencyPhone1: (emergencyPhone1 || '+919876543210').trim(),
      emergencyRelation1: (emergencyRelation1 || 'Family').trim(),
      emergencyPhone2: emergencyPhone2 ? emergencyPhone2.trim() : null,
      guideName: guideName ? guideName.trim() : 'Suresh Sharma',
      guidePhone: guidePhone ? guidePhone.trim() : '+919822001122',
      docType: docType.toUpperCase(),
      docHash,
      medicalClearance: {
        hasConditions: !!(effectiveConditions && effectiveConditions !== 'None'),
        preExistingConditions: effectiveConditions,
        allergies: allergies || 'None declared',
        doctorName: doctorName || 'Dr. R. K. Verma',
        status: 'VERIFIED',
        issuedAt: new Date().toISOString()
      },
      createdAt: new Date().toISOString()
    };

    db.saveTourist(touristRecord);

    // Build the Verifiable Pass Payload
    const passPayload = {
      v: 1,
      did: did.substring(0, 16), // Truncated DID for compact presentation
      didFull: did,
      name: touristRecord.fullName,
      bg: touristRecord.bloodGroup,
      em: touristRecord.emergencyPhone1,
      guide: touristRecord.guidePhone || 'NONE',
      med: touristRecord.medicalClearance.status,
      conditions: touristRecord.medicalClearance.preExistingConditions,
      ts: Date.now()
    };

    const signature = CryptoService.signPayload(passPayload);

    return res.status(201).json({
      status: 'SUCCESS',
      message: 'Tourist registered successfully with cryptographic DID.',
      did,
      tourist: {
        id: touristRecord.id,
        fullName: touristRecord.fullName,
        bloodGroup: touristRecord.bloodGroup,
        emergencyPhone1: touristRecord.emergencyPhone1,
        guideName: touristRecord.guideName,
        medicalClearance: touristRecord.medicalClearance
      },
      verifiablePass: {
        payload: passPayload,
        signature
      }
    });
  } catch (err) {
    console.error('Registration failed:', err);
    return res.status(500).json({ status: 'ERROR', error: 'Internal server error during registration.' });
  }
});

/**
 * POST /api/v1/tourists/location
 * Real-time GPS ingestion from mobile client over HTTP with Authority broadcast
 */
router.post('/location', (req, res) => {
  try {
    const { did, latitude, longitude, accuracy, speed, batteryLevel, fullName, breadcrumbs } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ status: 'ERROR', error: 'Missing coordinates' });
    }

    const payload = {
      did: did || 'tourist-mobile-node',
      fullName: fullName || 'Tourist Node',
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      accuracy: parseFloat(accuracy) || 5,
      speed: parseFloat(speed) || 0,
      batteryLevel: parseInt(batteryLevel, 10) || 80,
      breadcrumbs: Array.isArray(breadcrumbs) ? breadcrumbs.slice(-10) : [],
      timestamp: new Date().toISOString()
    };

    db.updateTouristLocation(payload.did, payload);

    const io = req.app.get('io');
    if (io) {
      io.emit('tourist:location_update', payload);
    }

    return res.json({ status: 'SUCCESS', message: 'Location updated', data: payload });
  } catch (err) {
    return res.status(500).json({ status: 'ERROR', error: err.message });
  }
});

/**
 * GET /api/v1/tourists/live-locations
 * Retrieves all currently broadcasting tourists with real-time GPS coordinates
 */
router.get('/live-locations', (req, res) => {
  const live = db.getLiveLocations();
  return res.json({ status: 'SUCCESS', count: live.length, locations: live });
});

/**
 * GET /api/v1/tourists
 * Retrieves all registered tourists for authority registry view
 */
router.get('/', (req, res) => {
  const all = db.getAllTourists().map(t => ({
    id: t.id,
    did: t.did,
    fullName: t.fullName,
    age: t.age,
    gender: t.gender,
    bloodGroup: t.bloodGroup,
    emergencyPhone1: t.emergencyPhone1,
    guideName: t.guideName,
    guidePhone: t.guidePhone,
    medicalStatus: t.medicalClearance ? t.medicalClearance.status : 'VERIFIED',
    conditions: t.medicalClearance ? t.medicalClearance.preExistingConditions : 'None',
    createdAt: t.createdAt
  }));
  return res.json({ status: 'SUCCESS', count: all.length, tourists: all });
});

/**
 * GET /api/v1/tourists/:did
 * Retrieves profile by DID (masks raw document identifiers).
 */
router.get('/:did', (req, res) => {
  const tourist = db.getTouristByDID(req.params.did) || db.findTouristByDIDShort(req.params.did);
  if (!tourist) {
    return res.status(404).json({ status: 'ERROR', error: 'Tourist not found for given DID.' });
  }

  // Mask sensitive identity fields
  const safeProfile = {
    ...tourist,
    docNumber: '********' + tourist.docHash.substring(0, 4)
  };

  return res.json({ status: 'SUCCESS', profile: safeProfile });
});

/**
 * DELETE /api/v1/tourists/:did
 * De-registers/removes a tourist from the system
 */
router.delete('/:did', (req, res) => {
  const success = db.deleteTourist(req.params.did);
  if (!success) {
    return res.status(404).json({ status: 'ERROR', error: 'Tourist not found for given identifier.' });
  }
  return res.json({ status: 'SUCCESS', message: 'Tourist de-registered and removed from system.' });
});

module.exports = router;
