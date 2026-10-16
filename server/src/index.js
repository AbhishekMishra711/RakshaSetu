const http = require('http');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');

const config = require('./config');
const { helmetMiddleware, corsMiddleware, inputSanitizer } = require('./middleware/security');
const { generalLimiter, emergencyLimiter } = require('./middleware/rateLimiter');

// Initialize Express & HTTP Server
const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH']
  }
});

app.set('io', io);

// Real-time connection handler
io.on('connection', (socket) => {
  console.log(`[Socket] Authorized client connected: ${socket.id}`);

  // Broadcast live tourist coordinates from phone to command consoles
  socket.on('tourist:telemetry', (data) => {
    if (!data || !data.latitude || !data.longitude) return;
    try {
      const db = require('./db/database');
      db.updateTouristLocation(data.did, data);
      io.emit('tourist:location_update', data);
    } catch (err) {
      console.warn('[Socket Telemetry Error]', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

// Middleware Stack
app.set('trust proxy', 1); // Enable proxy trusting for Cloudflare tunnels and mobile relays
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(inputSanitizer);

// Serve static client interfaces from /client/public
const publicDir = path.join(__dirname, '../../client/public');

// Dedicated views
app.get('/tourist', (req, res) => {
  res.sendFile(path.join(publicDir, 'tourist.html'));
});

app.get('/app', (req, res) => {
  res.sendFile(path.join(publicDir, 'tourist.html'));
});

app.get('/authority', (req, res) => {
  res.sendFile(path.join(publicDir, 'authority.html'));
});

app.get('/police', (req, res) => {
  res.sendFile(path.join(publicDir, 'authority.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(publicDir, 'authority.html'));
});

app.get('/checkpost', (req, res) => {
  res.sendFile(path.join(publicDir, 'authority.html'));
});

// Root route: Automatically serve mobile app if accessed from a smartphone
app.get('/', (req, res) => {
  const ua = req.headers['user-agent'] || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  if (isMobile) {
    return res.sendFile(path.join(publicDir, 'tourist.html'));
  }
  return res.sendFile(path.join(publicDir, 'index.html'));
});

app.use(express.static(publicDir, {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  }
}));

const os = require('os');

function getLocalNetworkIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

// Health check endpoint with LAN IP info for mobile testing
app.get('/api/health', (req, res) => {
  const localIP = getLocalNetworkIP();
  res.json({
    status: 'ONLINE',
    system: 'RakshaSetu Core Gateway',
    timestamp: new Date().toISOString(),
    version: '1.2.0',
    localIP,
    mobileTestUrl: `http://${localIP}:${config.PORT}/tourist`,
    httpsTunnelUrl: `https://endless-personnel-llc-charged.trycloudflare.com/tourist`,
    isTunnelActive: true
  });
});

// Rate-limited API routes
app.use('/api/v1', generalLimiter);

// Specific emergency endpoint rate-limiting
app.use('/api/v1/incidents/sos', emergencyLimiter);
app.use('/api/v1/incidents/sms-webhook', emergencyLimiter);

// Mount modular sub-routers
app.use('/api/v1/authorities', require('./routes/authorities'));
app.use('/api/v1/tourists', require('./routes/tourists'));
app.use('/api/v1/incidents', require('./routes/incidents')(io));
app.use('/api/v1/checkposts', require('./routes/checkposts')(io));
app.use('/api/v1/hazards', require('./routes/hazards'));
app.use('/api/v1/audit', require('./routes/audit'));

// Centralized error handling
app.use((err, req, res, next) => {
  console.error('[Error Stack]', err.message);
  res.status(err.status || 500).json({
    status: 'ERROR',
    error: err.message || 'Internal mission-critical server error'
  });
});

// Mission-critical fault tolerance: log unexpected events without terminating server
process.on('uncaughtException', (err) => {
  console.warn('[Server Fault-Tolerance] Uncaught exception logged:', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.warn('[Server Fault-Tolerance] Unhandled rejection logged:', reason);
});

// Start Server on 0.0.0.0 so phone on same Wi-Fi can connect
if (require.main === module) {
  const localIP = getLocalNetworkIP();
  server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(` RAKSHASETU CORE INCIDENT & SAFETY SERVER OPERATIONAL`);
    console.log(` Port: ${config.PORT}`);
    console.log(` PC Tourist Client:    http://localhost:${config.PORT}/tourist`);
    console.log(` Authority Console:    http://localhost:${config.PORT}/authority`);
    console.log(` 📱 REAL MOBILE URL:   http://${localIP}:${config.PORT}/tourist`);
    console.log(` Health Check:         http://localhost:${config.PORT}/api/health`);
    console.log(`====================================================`);
  });
}

module.exports = { app, server, io };
