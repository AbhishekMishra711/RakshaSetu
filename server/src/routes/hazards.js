const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/v1/hazards
 * Returns active hazard polygons for client offline GeoJSON caching
 */
router.get('/', (req, res) => {
  const hazards = db.getHazardPolygons();
  return res.json({ status: 'SUCCESS', count: hazards.length, hazards });
});

/**
 * POST /api/v1/hazards
 * Allows command dispatchers to establish a new emergency hazard perimeter
 */
router.post('/', (req, res) => {
  try {
    const { name, hazardType, severity, coordinates } = req.body;
    if (!name || !hazardType || !coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
      return res.status(400).json({
        status: 'ERROR',
        error: 'Invalid polygon format. Must include name, hazardType, and at least 3 coordinates.'
      });
    }

    const newHazard = {
      id: 'HAZ-' + Date.now().toString().slice(-4),
      name: name.trim(),
      hazardType: hazardType.toUpperCase(),
      severity: severity || 'HIGH',
      isActive: true,
      coordinates
    };

    db.addHazardPolygon(newHazard);
    return res.status(201).json({ status: 'SUCCESS', hazard: newHazard });
  } catch (err) {
    return res.status(500).json({ status: 'ERROR', error: 'Failed to create hazard zone.' });
  }
});

/**
 * DELETE /api/v1/hazards/:id
 * Removes a hazard polygon perimeter
 */
router.delete('/:id', (req, res) => {
  const success = db.deleteHazardPolygon(req.params.id);
  if (!success) {
    return res.status(404).json({ status: 'ERROR', error: 'Hazard polygon not found.' });
  }
  return res.json({ status: 'SUCCESS', message: 'Hazard polygon deleted successfully.' });
});

module.exports = router;
