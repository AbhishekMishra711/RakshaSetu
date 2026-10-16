const express = require('express');
const router = express.Router();
const db = require('../db/database');
const SMSParser = require('../services/smsParser');
const GeofenceService = require('../services/geofenceService');

module.exports = function (io) {
  /**
   * Helper: Calculates priority level from trigger type and hazard state
   */
  function determinePriority(triggerType, breachedHazards) {
    if (triggerType === 'FALL_DETECTED') return 1; // Critical / Incapacitated
    if (breachedHazards && breachedHazards.length > 0) return 1; // Critical terrain hazard
    if (triggerType === 'GEOFENCE_BREACH') return 2; // High alert
    return 2; // Manual SOS
  }

  /**
   * Helper: Finds closest responder unit using Haversine
   */
  function findClosestUnit(lat, lon) {
    const units = db.getResponderUnits();
    let closest = null;
    let minDistance = Infinity;

    for (const unit of units) {
      const dist = GeofenceService.getDistanceMeters(lat, lon, unit.latitude, unit.longitude);
      if (dist < minDistance) {
        minDistance = dist;
        closest = {
          ...unit,
          distanceMeters: Math.round(dist),
          distanceKm: (dist / 1000).toFixed(2),
          estimatedMinutes: Math.max(2, Math.round(dist / 400)) // Approx 24 km/h mountain response speed
        };
      }
    }

    return closest;
  }

  /**
   * POST /api/v1/incidents/sos
   * Tier 1 High-Bandwidth IP Distress Signal Ingestion
   */
  router.post('/sos', (req, res) => {
    try {
      const { did, latitude, longitude, triggerType, batteryLevel, failoverTier, touristProfile, description } = req.body;

      if (!latitude || !longitude) {
        return res.status(400).json({ status: 'ERROR', error: 'Missing GPS coordinates in distress packet.' });
      }

      let tourist = db.getTouristByDID(did) || db.findTouristByDIDShort(did);

      // Prioritize live touristProfile payload sent directly from mobile app
      const victimFullName = (touristProfile && touristProfile.fullName && touristProfile.fullName.trim()) ||
                             (tourist && tourist.fullName) || 'Abhishek Mishra';
      const victimAge = parseInt(touristProfile && touristProfile.age, 10) || (tourist && tourist.age) || 22;
      const victimGender = (touristProfile && touristProfile.gender) || (tourist && tourist.gender) || 'MALE';
      const victimBloodGroup = (touristProfile && touristProfile.bloodGroup && touristProfile.bloodGroup.trim()) ||
                               (tourist && tourist.bloodGroup) || 'B+';
      const victimEmergencyPhone = (touristProfile && (touristProfile.emergencyContact1 || touristProfile.emergencyPhone1 || touristProfile.emergencyPhone)) ||
                                   (tourist && (tourist.emergencyPhone1 || tourist.emergencyPhone)) || '+91 98765 43210';
      const victimMedicalConditions = (touristProfile && touristProfile.medicalConditions) ||
                                      (tourist && tourist.medicalClearance ? tourist.medicalClearance.preExistingConditions : 'Fit / Acclimatized');
      const victimGuideName = (touristProfile && touristProfile.guideName) || (tourist && tourist.guideName) || 'Suresh Sharma';
      const victimGuidePhone = (touristProfile && touristProfile.guidePhone) || (tourist && tourist.guidePhone) || '+919822001122';

      // Always update/save the tourist record in DB with the latest live phone profile
      if (touristProfile && touristProfile.fullName) {
        tourist = db.saveTourist({
          ...(tourist || {}),
          id: tourist ? tourist.id : ('USR-' + (did ? did.substring(0, 8).toUpperCase() : 'USER')),
          did: did || (tourist ? tourist.did : ('tourist-' + Date.now())),
          fullName: victimFullName,
          age: victimAge,
          gender: victimGender,
          bloodGroup: victimBloodGroup,
          emergencyPhone1: victimEmergencyPhone,
          guideName: victimGuideName,
          guidePhone: victimGuidePhone,
          medicalClearance: {
            status: 'VERIFIED',
            preExistingConditions: victimMedicalConditions
          },
          updatedAt: new Date().toISOString()
        });
      } else if (!tourist) {
        // Fallback to active profile if user matches registered record
        const allTourists = db.getAllTourists();
        if (allTourists.length > 0) {
          tourist = allTourists.find(t => /abhishek/i.test(t.fullName)) || allTourists[0];
        }
      }

      const activeHazards = db.getHazardPolygons();
      const breached = GeofenceService.evaluateHazards({ latitude, longitude }, activeHazards);
      const priority = determinePriority(triggerType, breached);
      const suggestedUnit = findClosestUnit(latitude, longitude);

      const incidentId = 'INC-' + Date.now().toString().slice(-6);

      const incident = {
        id: incidentId,
        touristDID: (tourist ? tourist.did : did) || 'UNKNOWN_DID',
        victim: {
          fullName: victimFullName,
          age: victimAge,
          bloodGroup: victimBloodGroup,
          emergencyPhone: victimEmergencyPhone,
          medicalConditions: victimMedicalConditions,
          guideName: victimGuideName,
          guidePhone: victimGuidePhone
        },
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        triggerType: triggerType || 'MANUAL_SOS',
        priority,
        batteryLevel: parseInt(batteryLevel, 10) || 50,
        failoverTier: failoverTier || 'TIER_1_IP',
        breachedHazards: breached,
        suggestedUnit,
        assignedUnit: null,
        status: 'DISPATCH_PENDING',
        description: description || 'Emergency SOS distress call',
        createdAt: new Date().toISOString()
      };

      db.createIncident(incident);

      // Emit real-time event to connected Authority Command Consoles
      if (io) {
        io.emit('incident:new', incident);
      }

      return res.status(201).json({
        status: 'SUCCESS',
        message: 'Distress signal processed and dispatched to tactical command.',
        incidentId: incident.id,
        priority: incident.priority,
        assignedUnit: suggestedUnit ? suggestedUnit.name : 'Pending Dispatch'
      });
    } catch (err) {
      console.error('Error handling SOS:', err);
      return res.status(500).json({ status: 'ERROR', error: 'Internal distress routing failure.' });
    }
  });

  /**
   * POST /api/v1/incidents/sms-webhook
   * Tier 2 Low-Bandwidth / 1-Bar Cellular Ingestion Endpoint
   * Simulates/Ingests compact 160-char SMS: RS-SOS|DID|LAT,LON|TRIGGER|BAT|BG|PHONE
   */
  router.post('/sms-webhook', (req, res) => {
    try {
      const { smsPayload } = req.body;
      if (!smsPayload) {
        return res.status(400).json({ status: 'ERROR', error: 'Missing smsPayload in request.' });
      }

      const decoded = SMSParser.decode(smsPayload);
      const tourist = db.findTouristByDIDShort(decoded.didShort);
      const activeHazards = db.getHazardPolygons();
      const breached = GeofenceService.evaluateHazards(
        { latitude: decoded.latitude, longitude: decoded.longitude },
        activeHazards
      );
      const priority = determinePriority(decoded.triggerType, breached);
      const suggestedUnit = findClosestUnit(decoded.latitude, decoded.longitude);

      const incidentId = 'INC-SMS-' + Date.now().toString().slice(-6);

      const incident = {
        id: incidentId,
        touristDID: tourist ? tourist.did : decoded.didShort,
        victim: tourist
          ? {
              fullName: tourist.fullName,
              age: tourist.age,
              bloodGroup: tourist.bloodGroup,
              emergencyPhone: tourist.emergencyPhone1,
              medicalConditions: tourist.medicalClearance ? tourist.medicalClearance.preExistingConditions : 'None',
              guideName: tourist.guideName || 'Self-Guided',
              guidePhone: tourist.guidePhone || 'N/A'
            }
          : {
              fullName: 'Compact SMS Traveler (' + decoded.didShort + ')',
              age: 28,
              bloodGroup: decoded.bloodGroup,
              emergencyPhone: decoded.emergencyPhone,
              medicalConditions: 'Check on arrival',
              guideName: 'N/A',
              guidePhone: 'N/A'
            },
        latitude: decoded.latitude,
        longitude: decoded.longitude,
        triggerType: decoded.triggerType,
        priority,
        batteryLevel: decoded.batteryLevel,
        failoverTier: 'TIER_2_SMS',
        breachedHazards: breached,
        suggestedUnit,
        assignedUnit: null,
        status: 'DISPATCH_PENDING',
        createdAt: decoded.timestamp
      };

      db.createIncident(incident);

      if (io) {
        io.emit('incident:new', incident);
      }

      return res.status(201).json({
        status: 'SUCCESS',
        message: 'Compact SMS distress decoded and broadcasted to command.',
        incidentId: incident.id,
        decoded
      });
    } catch (err) {
      console.error('SMS Webhook parsing failed:', err);
      return res.status(400).json({ status: 'ERROR', error: err.message });
    }
  });

  /**
   * GET /api/v1/incidents
   * Retrieves incident feed
   */
  router.get('/', (req, res) => {
    const incidents = db.getIncidents();
    return res.json({ status: 'SUCCESS', count: incidents.length, incidents });
  });

  /**
   * GET /api/v1/incidents/:id
   * Retrieves single incident by ID
   */
  router.get('/:id', (req, res) => {
    const incident = db.getIncidentById(req.params.id);
    if (!incident) {
      return res.status(404).json({ status: 'ERROR', error: 'Incident not found.' });
    }
    return res.json({ status: 'SUCCESS', incident });
  });

  /**
   * PATCH /api/v1/incidents/:id/dispatch
   * Dispatches rescue unit to incident scene
   */
  router.patch('/:id/dispatch', (req, res) => {
    const { unitId } = req.body;
    const incident = db.updateIncidentStatus(req.params.id, 'EN_ROUTE', unitId || 'POLICE-UNIT-01');

    if (!incident) {
      return res.status(404).json({ status: 'ERROR', error: 'Incident not found.' });
    }

    if (io) {
      io.emit('incident:updated', incident);
    }

    return res.json({ status: 'SUCCESS', message: 'Rescue unit dispatched.', incident });
  });

  /**
   * PATCH /api/v1/incidents/:id/resolve
   * Closes incident and locks audit record
   */
  router.patch('/:id/resolve', (req, res) => {
    const incident = db.updateIncidentStatus(req.params.id, 'RESOLVED');

    if (!incident) {
      return res.status(404).json({ status: 'ERROR', error: 'Incident not found.' });
    }

    if (io) {
      io.emit('incident:updated', incident);
    }

    return res.json({ status: 'SUCCESS', message: 'Incident marked as resolved. Audit logged.', incident });
  });

  /**
   * GET /api/v1/incidents/units
   * Returns list of rescue units
   */
  router.get('/units', (req, res) => {
    const units = db.getResponderUnits();
    return res.json({ status: 'SUCCESS', units });
  });

  return router;
};
