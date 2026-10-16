const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/rakshasetu',
  POSTGRES_URI: process.env.POSTGRES_URI || '',
  SECURITY: {
    HASH_SALT: process.env.HASH_SALT || 'raksha_setu_secure_salt_2026',
    SIGNATURE_SECRET: process.env.SIGNATURE_SECRET || 'rakshasetu_secret_key_authority_9941',
    JWT_SECRET: process.env.JWT_SECRET || 'rakshasetu_jwt_super_secret_key_2026',
    RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000,
    RATE_LIMIT_MAX_GENERAL: 200,
    RATE_LIMIT_MAX_EMERGENCY: 60
  },
  STORAGE: {
    DB_PATH: path.join(__dirname, '../data/rakshasetu_db.json'),
    UPLOAD_DIR: path.join(__dirname, '../uploads')
  }
};
