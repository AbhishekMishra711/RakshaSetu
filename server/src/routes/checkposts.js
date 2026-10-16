const express = require('express');
const router = express.Router();
const db = require('../db/database');
const CryptoService = require('../services/cryptoService');

module.exports = function (io) {
  /**
   * POST /api/v1/checkposts/scan
   * Ranger scans tourist QR pass at basecamp or trail gate
   */
  router.post('/scan', (req, res) => {
    try {
      const { qrPayload, signature, rangerId, checkpostName, action } = req.body;

      if (!qrPayload) {
        return res.status(400).json({ status: 'ERROR', error: 'Missing QR payload data.' });
      }

      let parsedPayload = qrPayload;
      if (typeof qrPayload === 'string') {
        try {
          parsedPayload = JSON.parse(qrPayload);
        } catch {
          return res.status(400).json({ status: 'ERROR', error: 'Malformed QR payload JSON.' });
        }
      }

      // Look up tourist record in database
      let touristRecord = db.getTouristByDID(parsedPayload.didFull || parsedPayload.did) ||
                          db.findTouristByDIDShort(parsedPayload.did);

      // Auto-register tourist in database if presented with valid pass details
      if (!touristRecord && (parsedPayload.name || parsedPayload.did)) {
        const fullDID = parsedPayload.didFull || parsedPayload.did || ('did:raksha:' + Date.now().toString(16));
        touristRecord = db.saveTourist({
          id: 'USR-' + fullDID.substring(0, 8).toUpperCase(),
          did: fullDID,
          fullName: parsedPayload.name || 'Arjun Verma',
          age: 28,
          gender: 'MALE',
          bloodGroup: parsedPayload.bg || parsedPayload.blood || 'O+',
          emergencyPhone1: parsedPayload.em || '+919876543210',
          guideName: parsedPayload.guide || 'Sonam Norbu (License: HP-TR-402)',
          guidePhone: parsedPayload.guide || '+919822001122',
          medicalClearance: {
            status: parsedPayload.med || 'VERIFIED',
            preExistingConditions: parsedPayload.conditions || 'Cleared'
          },
          createdAt: new Date().toISOString()
        });
      }

      // Verify digital signature if provided, or validate verifiable pass format
      let isSignatureValid = false;
      if (signature) {
        isSignatureValid = CryptoService.verifySignature(parsedPayload, signature);
      } else if (parsedPayload.sig) {
        const { sig, ...rest } = parsedPayload;
        isSignatureValid = CryptoService.verifySignature(rest, sig);
      } else {
        // Valid if recognized in DB or has valid verifiable passport payload structure
        isSignatureValid = !!(touristRecord || (parsedPayload.name && (parsedPayload.did || parsedPayload.bg)));
      }

      const logEntry = {
        id: 'SCAN-' + Date.now().toString().slice(-6),
        did: parsedPayload.didFull || parsedPayload.did || (touristRecord ? touristRecord.did : 'UNKNOWN'),
        touristName: parsedPayload.name || (touristRecord ? touristRecord.fullName : 'Tourist'),
        bloodGroup: parsedPayload.bg || parsedPayload.blood || (touristRecord ? touristRecord.bloodGroup : 'N/A'),
        medicalClearance: parsedPayload.med || (touristRecord && touristRecord.medicalClearance ? touristRecord.medicalClearance.status : 'VERIFIED'),
        medicalConditions: parsedPayload.conditions || (touristRecord && touristRecord.medicalClearance ? touristRecord.medicalClearance.preExistingConditions : 'None'),
        guidePhone: parsedPayload.guide || (touristRecord ? touristRecord.guidePhone || touristRecord.guideName : 'N/A'),
        checkpostName: checkpostName || 'Rohtang Pass Basecamp Checkpost',
        rangerId: rangerId || 'RANGER-OFFICER-07',
        action: (action || 'ENTRY').toUpperCase(), // ENTRY or EXIT
        isSignatureValid,
        timestamp: new Date().toISOString()
      };

      db.addCheckpostLog(logEntry);
      const headcount = db.getTrailHeadcount();

      if (io) {
        io.emit('checkpost:scanned', { log: logEntry, headcount });
      }

      return res.status(200).json({
        status: 'SUCCESS',
        isSignatureValid,
        log: logEntry,
        headcount
      });
    } catch (err) {
      console.error('Checkpost verification error:', err);
      return res.status(500).json({ status: 'ERROR', error: 'Failed to process checkpost scan.' });
    }
  });

  /**
   * GET /api/v1/checkposts/headcount
   * Returns current active headcount of tourists on trail
   */
  router.get('/headcount', (req, res) => {
    const authorityId = req.query.authorityId;
    const checkpostId = req.query.checkpostId;
    const headcount = db.getTrailHeadcount(checkpostId);
    return res.json({ status: 'SUCCESS', headcount });
  });

  /**
   * GET /api/v1/checkposts/logs
   * Returns scan history
   */
  router.get('/logs', (req, res) => {
    const logs = db.getCheckpostLogs(req.query.checkpostId);
    return res.json({ status: 'SUCCESS', count: logs.length, logs });
  });

  /**
   * GET /api/v1/checkposts
   * Lists checkposts (optionally filtered by authorityId)
   */
  router.get('/', (req, res) => {
    const checkposts = db.getCheckposts(req.query.authorityId);
    return res.json({ status: 'SUCCESS', count: checkposts.length, checkposts });
  });

  /**
   * POST /api/v1/checkposts
   * Creates a new checkpost station under an authority
   */
  router.post('/', (req, res) => {
    try {
      const { name, authorityId, latitude, longitude, contactPhone, notes, loginId, password } = req.body;
      if (!name) {
        return res.status(400).json({ status: 'ERROR', error: 'Checkpost name is required.' });
      }

      const created = db.createCheckpost({
        name,
        authorityId: authorityId || 'AUTH-HP-01',
        latitude: parseFloat(latitude) || 32.3715,
        longitude: parseFloat(longitude) || 77.2450,
        contactPhone: contactPhone || '+91 98220 00000',
        notes: notes || 'Trailhead gate station',
        loginId,
        password
      });

      return res.status(201).json({ status: 'SUCCESS', message: 'Checkpost created successfully.', checkpost: created });
    } catch (err) {
      return res.status(500).json({ status: 'ERROR', error: err.message });
    }
  });

  /**
   * DELETE /api/v1/checkposts/:id
   * Removes a checkpost
   */
  router.delete('/:id', (req, res) => {
    const success = db.deleteCheckpost(req.params.id);
    if (!success) {
      return res.status(404).json({ status: 'ERROR', error: 'Checkpost not found.' });
    }
    return res.json({ status: 'SUCCESS', message: 'Checkpost deleted successfully.' });
  });

  /**
   * POST /api/v1/checkposts/login
   * Authenticates checkpost station personnel
   */
  router.post('/login', (req, res) => {
    const { loginId, password } = req.body;
    if (!loginId || !password) {
      return res.status(400).json({ status: 'ERROR', error: 'Missing login credentials.' });
    }

    const checkpost = db.getCheckpostById(loginId.trim());
    if (!checkpost || checkpost.password !== password) {
      return res.status(401).json({ status: 'ERROR', error: 'Invalid checkpost station ID or password.' });
    }

    return res.json({
      status: 'SUCCESS',
      role: 'CHECKPOST',
      checkpost: {
        id: checkpost.id,
        authorityId: checkpost.authorityId,
        name: checkpost.name,
        latitude: checkpost.latitude,
        longitude: checkpost.longitude,
        contactPhone: checkpost.contactPhone,
        notes: checkpost.notes
      }
    });
  });

  return router;
};
