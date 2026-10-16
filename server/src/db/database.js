const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Client } = require('pg');
const config = require('../config');
const CryptoService = require('../services/cryptoService');

class Database {
  constructor() {
    this.dbPath = config.STORAGE.DB_PATH;
    this.isMongoConnected = false;
    this.isPgConnected = false;
    this.pgClient = null;

    this.data = {
      authorities: [],
      checkposts: [],
      tourists: {},
      hazard_polygons: [],
      incidents: [],
      checkpost_logs: [],
      audit_ledger: [],
      responder_units: [],
      live_locations: {}
    };

    this.init();
    this.tryPgConnection();
    this.tryMongoConnection();
  }

  init() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf8');
        this.data = { ...this.data, ...JSON.parse(raw) };
      } catch (err) {
        console.error('Initializing fresh store:', err.message);
        this.seedInitialData();
      }
    } else {
      this.seedInitialData();
    }

    // Ensure authorities and checkposts collections exist
    if (!this.data.authorities || this.data.authorities.length === 0) {
      this.seedInitialAuthoritiesAndCheckposts();
    }
  }

  async tryPgConnection() {
    if (!config.POSTGRES_URI) return;
    try {
      this.pgClient = new Client({
        connectionString: config.POSTGRES_URI,
        ssl: { rejectUnauthorized: false }
      });
      this.pgClient.on('error', (err) => {
        console.warn('[DB] PostgreSQL socket event (non-fatal):', err.message);
        this.isPgConnected = false;
      });
      await this.pgClient.connect();
      this.isPgConnected = true;
      console.log('[DB] Connected successfully to Neon PostgreSQL Cloud');
      await this.initPgTables();
      await this.syncActiveDataToPg();
    } catch (err) {
      console.warn(`[DB] Neon PostgreSQL connection note (${err.message}). Utilizing persistent file store.`);
    }
  }

  async initPgTables() {
    if (!this.isPgConnected || !this.pgClient) return;
    try {
      await this.pgClient.query(`
        CREATE TABLE IF NOT EXISTS authorities (
          id VARCHAR(64) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          state VARCHAR(100),
          area VARCHAR(150),
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION,
          pincode VARCHAR(20),
          country VARCHAR(100) DEFAULT 'India',
          email VARCHAR(150) UNIQUE,
          password VARCHAR(255),
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS checkposts (
          id VARCHAR(64) PRIMARY KEY,
          authority_id VARCHAR(64),
          name VARCHAR(255) NOT NULL,
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION,
          login_id VARCHAR(100) UNIQUE,
          password VARCHAR(255),
          contact_phone VARCHAR(50),
          notes TEXT,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS incidents (
          id VARCHAR(64) PRIMARY KEY,
          tourist_did VARCHAR(128),
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION,
          trigger_type VARCHAR(100),
          failover_tier VARCHAR(50),
          status VARCHAR(50),
          priority INT,
          description TEXT,
          assigned_unit VARCHAR(100),
          created_at TIMESTAMP DEFAULT NOW(),
          resolved_at TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS tourists (
          did VARCHAR(128) PRIMARY KEY,
          full_name VARCHAR(255),
          age INT,
          gender VARCHAR(20),
          blood_group VARCHAR(20),
          emergency_phone1 VARCHAR(50),
          guide_name VARCHAR(150),
          doc_hash VARCHAR(128),
          location_history JSONB,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS hazard_polygons (
          id VARCHAR(64) PRIMARY KEY,
          authority_id VARCHAR(64),
          name VARCHAR(255),
          hazard_type VARCHAR(50),
          severity VARCHAR(50),
          coordinates JSONB,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS checkpost_logs (
          id SERIAL PRIMARY KEY,
          checkpost_id VARCHAR(64),
          tourist_did VARCHAR(128),
          action VARCHAR(20),
          timestamp TIMESTAMP DEFAULT NOW()
        );
      `);
      console.log('[DB] Neon PostgreSQL tables verified & ready.');
    } catch (err) {
      console.warn('[DB] PG Schema Init Warning:', err.message);
    }
  }

  async syncActiveDataToPg() {
    if (!this.isPgConnected || !this.pgClient) return;
    try {
      // Sync authorities
      for (const auth of this.data.authorities) {
        await this.pgClient.query(
          `INSERT INTO authorities (id, name, state, area, latitude, longitude, pincode, country, email, password)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET name = $2, state = $3, area = $4, email = $9, password = $10`,
          [auth.id, auth.name, auth.state, auth.area, auth.latitude, auth.longitude, auth.pincode, auth.country, auth.email, auth.password]
        );
      }

      // Sync checkposts
      for (const cp of this.data.checkposts) {
        await this.pgClient.query(
          `INSERT INTO checkposts (id, authority_id, name, latitude, longitude, login_id, password, contact_phone, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO UPDATE SET name = $3, authority_id = $2, contact_phone = $8, notes = $9`,
          [cp.id, cp.authorityId, cp.name, cp.latitude, cp.longitude, cp.loginId, cp.password, cp.contactPhone, cp.notes]
        );
      }
    } catch (err) {
      console.warn('[DB PG Sync Warning]', err.message);
    }
  }

  async tryMongoConnection() {
    if (!config.MONGODB_URI) return;
    try {
      await mongoose.connect(config.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000
      });
      this.isMongoConnected = true;
      const host = config.MONGODB_URI.split('@').pop().split('?')[0];
      console.log(`[DB] Connected successfully to MongoDB Atlas Cloud: ${host}`);
    } catch (err) {
      // Offline fallback silent
    }
  }

  seedInitialData() {
    this.data.hazard_polygons = [
      {
        id: 'HAZ-001',
        name: 'Rohtang Pass Steep Cliff Edge',
        hazardType: 'CLIFF',
        severity: 'CRITICAL',
        isActive: true,
        coordinates: [
          [32.3715, 77.2450],
          [32.3730, 77.2510],
          [32.3680, 77.2530],
          [32.3665, 77.2470]
        ]
      },
      {
        id: 'HAZ-002',
        name: 'Kedarnath Valley Flash Flood Washout',
        hazardType: 'FLOOD',
        severity: 'HIGH',
        isActive: true,
        coordinates: [
          [30.7320, 79.0640],
          [30.7380, 79.0710],
          [30.7340, 79.0760],
          [30.7290, 79.0680]
        ]
      },
      {
        id: 'HAZ-003',
        name: 'Solang Ridge Active Landslide Corridor',
        hazardType: 'LANDSLIDE',
        severity: 'CRITICAL',
        isActive: true,
        coordinates: [
          [32.3150, 77.1550],
          [32.3210, 77.1620],
          [32.3180, 77.1680],
          [32.3120, 77.1600]
        ]
      }
    ];

    this.data.responder_units = [
      {
        id: 'UNIT-P1',
        name: 'Police Tactical Van 04',
        type: 'POLICE',
        latitude: 32.3690,
        longitude: 77.2400,
        status: 'AVAILABLE',
        callsign: 'EAGLE-ONE'
      },
      {
        id: 'UNIT-F2',
        name: 'Forest Ranger Patrol Unit 02',
        type: 'FOREST_RANGER',
        latitude: 32.3180,
        longitude: 77.1500,
        status: 'AVAILABLE',
        callsign: 'PINE-RESCUE'
      },
      {
        id: 'UNIT-M1',
        name: 'High-Altitude EMS Ambulance 01',
        type: 'MEDICAL_EMS',
        latitude: 32.3600,
        longitude: 77.2350,
        status: 'AVAILABLE',
        callsign: 'MEDIC-AIR'
      }
    ];

    const genesisBlock = CryptoService.createAuditBlock(null, {
      incidentId: 'GENESIS',
      actionType: 'SYSTEM_GENESIS_INITIALIZED',
      eventData: { message: 'RakshaSetu Immutable Audit Ledger Initialized' }
    });
    this.data.audit_ledger = [genesisBlock];

    this.seedInitialAuthoritiesAndCheckposts();
    this.persist();
  }

  seedInitialAuthoritiesAndCheckposts() {
    this.data.authorities = [
      {
        id: 'AUTH-HP-01',
        name: 'Himachal Pradesh Mountain Command',
        state: 'Himachal Pradesh',
        area: 'Kullu & Manali Sector',
        latitude: 32.2432,
        longitude: 77.1892,
        pincode: '175131',
        country: 'India',
        email: 'kullu.command@rakshasetu.com',
        password: 'Password@123',
        createdAt: new Date().toISOString()
      },
      {
        id: 'AUTH-UK-02',
        name: 'Kedarnath High-Altitude Disaster Response',
        state: 'Uttarakhand',
        area: 'Kedarnath Valley',
        latitude: 30.7346,
        longitude: 79.0669,
        pincode: '246445',
        country: 'India',
        email: 'kedarnath.command@rakshasetu.com',
        password: 'Password@123',
        createdAt: new Date().toISOString()
      }
    ];

    this.data.checkposts = [
      {
        id: 'CP-ROHTANG-01',
        authorityId: 'AUTH-HP-01',
        name: 'Rohtang Pass South Gate Checkpost',
        latitude: 32.3715,
        longitude: 77.2450,
        loginId: 'cp_rohtang_south',
        password: 'Password@123',
        contactPhone: '+91 98220 11223',
        notes: 'Altitude 3,978m. Gateway to Lahaul Valley.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'CP-SOLANG-02',
        authorityId: 'AUTH-HP-01',
        name: 'Solang Valley Basecamp Station',
        latitude: 32.3160,
        longitude: 77.1560,
        loginId: 'cp_solang_basecamp',
        password: 'Password@123',
        contactPhone: '+91 98220 44556',
        notes: 'Trailhead verification & biometric entry checkpoint.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'CP-GAURIKUND-03',
        authorityId: 'AUTH-UK-02',
        name: 'Gaurikund Pilgrim Trailhead Checkpost',
        latitude: 30.6520,
        longitude: 79.0270,
        loginId: 'cp_gaurikund',
        password: 'Password@123',
        contactPhone: '+91 98330 99887',
        notes: 'Base trailhead for Kedarnath Yatra pilgrims.',
        createdAt: new Date().toISOString()
      }
    ];
  }

  persist() {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist database to disk:', err.message);
    }
  }

  // --- Multi-Tenant Regional Authorities CRUD ---
  getAuthorities() {
    return this.data.authorities || [];
  }

  getAuthorityById(id) {
    return (this.data.authorities || []).find(a => a.id === id || a.email === id) || null;
  }

  createAuthority(authData) {
    const cleanArea = (authData.area || authData.name || 'Region').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanState = (authData.state || 'in').toLowerCase().replace(/[^a-z0-9]/g, '');
    const generatedEmail = authData.email || `${cleanArea}.${cleanState}@rakshasetu.com`;
    const generatedPassword = authData.password || 'Auth@raksha2026';

    const newAuth = {
      id: 'AUTH-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      name: authData.name || `${authData.area} Regional Command`,
      state: authData.state || 'Himachal Pradesh',
      area: authData.area || 'Regional Sector',
      latitude: parseFloat(authData.latitude) || 32.2432,
      longitude: parseFloat(authData.longitude) || 77.1892,
      pincode: authData.pincode || '175131',
      country: authData.country || 'India',
      email: generatedEmail,
      password: generatedPassword,
      createdAt: new Date().toISOString()
    };

    if (!this.data.authorities) this.data.authorities = [];
    this.data.authorities.push(newAuth);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO authorities (id, name, state, area, latitude, longitude, pincode, country, email, password)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [newAuth.id, newAuth.name, newAuth.state, newAuth.area, newAuth.latitude, newAuth.longitude, newAuth.pincode, newAuth.country, newAuth.email, newAuth.password]
      ).catch(() => {});
    }

    return newAuth;
  }

  deleteAuthority(id) {
    const initialLen = this.data.authorities.length;
    this.data.authorities = this.data.authorities.filter(a => a.id !== id);
    // Also remove associated checkposts
    this.data.checkposts = this.data.checkposts.filter(cp => cp.authorityId !== id);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query('DELETE FROM checkposts WHERE authority_id = $1', [id]).catch(() => {});
      this.pgClient.query('DELETE FROM authorities WHERE id = $1', [id]).catch(() => {});
    }

    return this.data.authorities.length !== initialLen;
  }

  // --- Checkposts CRUD ---
  getCheckposts(authorityId = null) {
    const list = this.data.checkposts || [];
    if (authorityId) {
      return list.filter(cp => cp.authorityId === authorityId);
    }
    return list;
  }

  getCheckpostById(id) {
    return (this.data.checkposts || []).find(cp => cp.id === id || cp.loginId === id) || null;
  }

  createCheckpost(cpData) {
    const cleanName = (cpData.name || 'station').toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 16);
    const generatedLogin = cpData.loginId || `cp_${cleanName}`;
    const generatedPassword = cpData.password || 'Checkpost@2026';

    const newCp = {
      id: 'CP-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      authorityId: cpData.authorityId || 'AUTH-HP-01',
      name: cpData.name || 'Tactical Checkpost',
      latitude: parseFloat(cpData.latitude) || 32.3715,
      longitude: parseFloat(cpData.longitude) || 77.2450,
      loginId: generatedLogin,
      password: generatedPassword,
      contactPhone: cpData.contactPhone || '+91 98220 00111',
      notes: cpData.notes || 'Trailhead gate station',
      createdAt: new Date().toISOString()
    };

    if (!this.data.checkposts) this.data.checkposts = [];
    this.data.checkposts.push(newCp);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO checkposts (id, authority_id, name, latitude, longitude, login_id, password, contact_phone, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [newCp.id, newCp.authorityId, newCp.name, newCp.latitude, newCp.longitude, newCp.loginId, newCp.password, newCp.contactPhone, newCp.notes]
      ).catch(() => {});
    }

    return newCp;
  }

  deleteCheckpost(id) {
    const initialLen = this.data.checkposts.length;
    this.data.checkposts = this.data.checkposts.filter(cp => cp.id !== id);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query('DELETE FROM checkposts WHERE id = $1', [id]).catch(() => {});
    }

    return this.data.checkposts.length !== initialLen;
  }

  // --- Tourist Operations & Last 10 Distinct GPS Locations ---
  saveTourist(tourist) {
    this.data.tourists[tourist.did] = tourist;
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO tourists (did, full_name, age, gender, blood_group, emergency_phone1, guide_name, doc_hash, location_history)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (did) DO UPDATE SET full_name = $2, blood_group = $5, location_history = $9`,
        [
          tourist.did,
          tourist.fullName,
          tourist.age,
          tourist.gender,
          tourist.bloodGroup,
          tourist.emergencyPhone1,
          tourist.guideName,
          tourist.docHash,
          JSON.stringify(tourist.locationHistory || [])
        ]
      ).catch(() => {});
    }

    return tourist;
  }

  getTouristByDID(did) {
    return this.data.tourists[did] || null;
  }

  findTouristByDIDShort(didShort) {
    if (!didShort) return null;
    const cleanShort = didShort.toLowerCase();
    for (const did in this.data.tourists) {
      if (did.toLowerCase().startsWith(cleanShort)) {
        return this.data.tourists[did];
      }
    }
    return null;
  }

  getAllTourists() {
    return Object.values(this.data.tourists);
  }

  deleteTourist(did) {
    if (this.data.tourists[did]) {
      delete this.data.tourists[did];
      this.persist();
      return true;
    }
    const found = this.findTouristByDIDShort(did);
    if (found) {
      delete this.data.tourists[found.did];
      this.persist();
      return true;
    }
    return false;
  }

  // --- Live Tourist GPS Telemetry & Breadcrumbs (Last 10 Distinct Positions) ---
  updateTouristLocation(did, locationData) {
    if (!this.data.live_locations) {
      this.data.live_locations = {};
    }

    const currentLat = parseFloat(locationData.latitude);
    const currentLon = parseFloat(locationData.longitude);

    // Retrieve or initialize breadcrumbs
    let breadcrumbs = [];
    if (locationData.breadcrumbs && Array.isArray(locationData.breadcrumbs) && locationData.breadcrumbs.length > 0) {
      breadcrumbs = locationData.breadcrumbs.slice(-10);
    } else {
      const prev = this.data.live_locations[did]?.breadcrumbs || [];
      const newEntry = {
        latitude: currentLat,
        longitude: currentLon,
        altitude: locationData.altitude || null,
        accuracy: locationData.accuracy || 5,
        timestamp: Date.now()
      };
      breadcrumbs = [...prev, newEntry].slice(-10);
    }

    const entry = {
      ...locationData,
      did,
      latitude: currentLat,
      longitude: currentLon,
      breadcrumbs,
      lastSeen: Date.now()
    };

    this.data.live_locations[did] = entry;

    if (this.data.tourists[did]) {
      this.data.tourists[did].lastLatitude = currentLat;
      this.data.tourists[did].lastLongitude = currentLon;
      this.data.tourists[did].lastAccuracy = locationData.accuracy;
      this.data.tourists[did].locationHistory = breadcrumbs;
      this.data.tourists[did].lastSeen = Date.now();
    }

    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `UPDATE tourists SET location_history = $1 WHERE did = $2`,
        [JSON.stringify(breadcrumbs), did]
      ).catch(() => {});
    }
  }

  getLiveLocations() {
    if (!this.data.live_locations) {
      this.data.live_locations = {};
    }
    return Object.values(this.data.live_locations);
  }

  // --- Hazard Polygons ---
  getHazardPolygons() {
    return this.data.hazard_polygons;
  }

  addHazardPolygon(polygon) {
    this.data.hazard_polygons.push(polygon);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO hazard_polygons (id, authority_id, name, hazard_type, severity, coordinates)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [polygon.id, polygon.authorityId || 'AUTH-HP-01', polygon.name, polygon.hazardType, polygon.severity, JSON.stringify(polygon.coordinates)]
      ).catch(() => {});
    }

    return polygon;
  }

  deleteHazardPolygon(id) {
    const initialLen = this.data.hazard_polygons.length;
    this.data.hazard_polygons = this.data.hazard_polygons.filter(h => h.id !== id);
    if (this.data.hazard_polygons.length !== initialLen) {
      this.persist();
      if (this.isPgConnected && this.pgClient) {
        this.pgClient.query('DELETE FROM hazard_polygons WHERE id = $1', [id]).catch(() => {});
      }
      return true;
    }
    return false;
  }

  // --- Incidents ---
  createIncident(incident) {
    this.data.incidents.unshift(incident);

    const lastBlock = this.data.audit_ledger[this.data.audit_ledger.length - 1];
    const newBlock = CryptoService.createAuditBlock(lastBlock, {
      incidentId: incident.id,
      actionType: 'INCIDENT_CREATED',
      eventData: {
        trigger: incident.triggerType,
        tier: incident.failoverTier,
        lat: incident.latitude,
        lon: incident.longitude,
        did: incident.touristDID,
        description: incident.description
      }
    });
    this.data.audit_ledger.push(newBlock);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO incidents (id, tourist_did, latitude, longitude, trigger_type, failover_tier, status, priority, description, assigned_unit)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [incident.id, incident.touristDID, incident.latitude, incident.longitude, incident.triggerType, incident.failoverTier, incident.status, incident.priority, incident.description, incident.assignedUnit]
      ).catch(() => {});
    }

    return incident;
  }

  getIncidents() {
    return this.data.incidents;
  }

  getIncidentById(id) {
    return this.data.incidents.find((inc) => inc.id === id) || null;
  }

  updateIncidentStatus(incidentId, status, unitId = null) {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return null;

    inc.status = status;
    if (unitId) {
      inc.assignedUnit = unitId;
      inc.dispatchedAt = new Date().toISOString();
    }
    if (status === 'RESOLVED') {
      inc.resolvedAt = new Date().toISOString();
    }

    const lastBlock = this.data.audit_ledger[this.data.audit_ledger.length - 1];
    const newBlock = CryptoService.createAuditBlock(lastBlock, {
      incidentId,
      actionType: status === 'RESOLVED' ? 'INCIDENT_RESOLVED' : 'UNIT_DISPATCHED',
      eventData: { status, assignedUnit: unitId }
    });
    this.data.audit_ledger.push(newBlock);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `UPDATE incidents SET status = $1, assigned_unit = COALESCE($2, assigned_unit), resolved_at = $3 WHERE id = $4`,
        [status, unitId, status === 'RESOLVED' ? new Date().toISOString() : null, incidentId]
      ).catch(() => {});
    }

    return inc;
  }

  // --- Checkpost Operations ---
  addCheckpostLog(log) {
    this.data.checkpost_logs.unshift(log);
    this.persist();

    if (this.isPgConnected && this.pgClient) {
      this.pgClient.query(
        `INSERT INTO checkpost_logs (checkpost_id, tourist_did, action)
         VALUES ($1, $2, $3)`,
        [log.checkpostId || 'CP-ROHTANG-01', log.touristDID || log.did || 'UNKNOWN', log.action]
      ).catch(() => {});
    }

    return log;
  }

  getCheckpostLogs(checkpostId = null) {
    const logs = this.data.checkpost_logs || [];
    if (checkpostId) {
      return logs.filter(l => l.checkpostId === checkpostId);
    }
    return logs;
  }

  getTrailHeadcount(checkpostId = null) {
    let entries = 0;
    let exits = 0;
    const logs = this.getCheckpostLogs(checkpostId);
    for (const log of logs) {
      if (log.action === 'ENTRY') entries++;
      if (log.action === 'EXIT') exits++;
    }
    return {
      totalEntries: entries,
      totalExits: exits,
      currentlyOnTrail: Math.max(0, entries - exits)
    };
  }

  // --- Audit Ledger ---
  getAuditLedger() {
    return this.data.audit_ledger;
  }

  // --- Responder Units ---
  getResponderUnits() {
    return this.data.responder_units;
  }

  getDbStatus() {
    return {
      type: this.isPgConnected ? 'Neon PostgreSQL Cloud (Connected)' : (this.isMongoConnected ? 'MongoDB (Connected)' : 'Embedded Persistent Store'),
      isPgConnected: this.isPgConnected,
      isMongoConnected: this.isMongoConnected,
      totalAuthorities: (this.data.authorities || []).length,
      totalCheckposts: (this.data.checkposts || []).length,
      totalTourists: Object.keys(this.data.tourists).length,
      totalIncidents: this.data.incidents.length,
      totalAuditBlocks: this.data.audit_ledger.length
    };
  }
}

module.exports = new Database();
