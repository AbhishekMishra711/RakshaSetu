const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * POST /api/v1/authorities/login
 * Unified Auth endpoint for Admin, Regional Authorities, and Checkposts
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ status: 'ERROR', error: 'Missing email / login ID and password.' });
  }

  const cleanEmail = email.trim();

  // 1. Check System Admin credentials
  if (cleanEmail === 'admin@rakshasetu.com' && password === 'admin@rakshasetu.com') {
    return res.json({
      status: 'SUCCESS',
      role: 'ADMIN',
      user: {
        id: 'ADMIN-SUPER-01',
        name: 'National Disaster Management / Central Safety Admin',
        email: 'admin@rakshasetu.com',
        role: 'ADMIN'
      }
    });
  }

  // 2. Check Regional Authority credentials
  const auth = db.getAuthorityById(cleanEmail);
  if (auth && auth.password === password) {
    return res.json({
      status: 'SUCCESS',
      role: 'AUTHORITY',
      user: {
        id: auth.id,
        name: auth.name,
        state: auth.state,
        area: auth.area,
        latitude: auth.latitude,
        longitude: auth.longitude,
        email: auth.email,
        role: 'AUTHORITY'
      }
    });
  }

  // 3. Check Checkpost Station credentials
  const checkpost = db.getCheckpostById(cleanEmail);
  if (checkpost && checkpost.password === password) {
    return res.json({
      status: 'SUCCESS',
      role: 'CHECKPOST',
      user: {
        id: checkpost.id,
        authorityId: checkpost.authorityId,
        name: checkpost.name,
        latitude: checkpost.latitude,
        longitude: checkpost.longitude,
        contactPhone: checkpost.contactPhone,
        role: 'CHECKPOST'
      }
    });
  }

  return res.status(401).json({ status: 'ERROR', error: 'Invalid login credentials.' });
});

/**
 * GET /api/v1/authorities
 * Lists all regional authorities
 */
router.get('/', (req, res) => {
  const authorities = db.getAuthorities().map(a => ({
    id: a.id,
    name: a.name,
    state: a.state,
    area: a.area,
    latitude: a.latitude,
    longitude: a.longitude,
    pincode: a.pincode,
    country: a.country,
    email: a.email,
    password: a.password,
    createdAt: a.createdAt,
    checkpostsCount: db.getCheckposts(a.id).length
  }));
  return res.json({ status: 'SUCCESS', count: authorities.length, authorities });
});

/**
 * POST /api/v1/authorities
 * Admin creates a new regional authority
 */
router.post('/', (req, res) => {
  try {
    const { name, state, area, latitude, longitude, pincode, country, email, password } = req.body;
    if (!state || !area) {
      return res.status(400).json({ status: 'ERROR', error: 'State and Area name are required.' });
    }

    const created = db.createAuthority({
      name: name || `${area} Regional Safety Command`,
      state,
      area,
      latitude: parseFloat(latitude) || 32.2432,
      longitude: parseFloat(longitude) || 77.1892,
      pincode: pincode || '175131',
      country: country || 'India',
      email,
      password
    });

    return res.status(201).json({
      status: 'SUCCESS',
      message: 'Regional Authority onboarded successfully.',
      authority: created
    });
  } catch (err) {
    return res.status(500).json({ status: 'ERROR', error: err.message });
  }
});

/**
 * DELETE /api/v1/authorities/:id
 * Admin deletes a regional authority
 */
router.delete('/:id', (req, res) => {
  const success = db.deleteAuthority(req.params.id);
  if (!success) {
    return res.status(404).json({ status: 'ERROR', error: 'Authority not found.' });
  }
  return res.json({ status: 'SUCCESS', message: 'Regional Authority and its checkposts removed.' });
});

module.exports = router;
