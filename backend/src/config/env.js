const path = require('node:path');

const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '127.0.0.1',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  dataDir: process.env.DATA_DIR || path.join(BACKEND_ROOT, 'src', 'data'),
  frontendDir: process.env.FRONTEND_DIR || path.join(PROJECT_ROOT, 'frontend')
};
