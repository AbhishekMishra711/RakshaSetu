const rateLimit = require('express-rate-limit');
const config = require('../config');

// Standard API rate limiter
const generalLimiter = rateLimit({
  windowMs: config.SECURITY.RATE_LIMIT_WINDOW_MS,
  max: config.SECURITY.RATE_LIMIT_MAX_GENERAL,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'ERROR',
    error: 'Too many requests from this client. Rate limit threshold exceeded.'
  }
});

// Emergency SOS alert limiter (higher frequency allowed for bursts, but prevents DDoS)
const emergencyLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: config.SECURITY.RATE_LIMIT_MAX_EMERGENCY,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'ERROR',
    error: 'Emergency rate limit threshold exceeded. Please retry in 60 seconds.'
  }
});

module.exports = {
  generalLimiter,
  emergencyLimiter
};
