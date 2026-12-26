'use strict';

require('dotenv').config({ quiet: true });

/**
 * Read configuration from the environment.
 * The API uses a real Firebase project only. FIREBASE_PROJECT_ID is required.
 */
function getConfig() {
  const projectId = String(process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || '').trim();
  if (!projectId) {
    throw new Error(
      'FIREBASE_PROJECT_ID is not set. Add FIREBASE_PROJECT_ID=<your-project-id> to server/.env or to the host environment.',
    );
  }

  const envPort = process.env.PORT === undefined ? '' : String(process.env.PORT).trim();
  // Some shells define PORT=0. Treat 0 or an empty value as not set.
  const rawPort = envPort === '' || envPort === '0' ? '3000' : envPort;
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a whole number from 1 to 65535 (got "${rawPort}").`);
  }

  const host = String(process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';

  return { port, host, projectId };
}

/**
 * Refuse to start the API with emulator settings or an emulator project id.
 * Emulator variables are for tests only. The server must use real Firebase.
 */
function assertRealFirebaseConfig({ projectId }) {
  for (const name of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
    if (process.env[name]) {
      throw new Error(
        `${name} is set. This backend uses real Firebase only. Remove emulator settings from server/.env and the host environment.`,
      );
    }
  }
  if (projectId.startsWith('demo-')) {
    throw new Error(
      `FIREBASE_PROJECT_ID "${projectId}" is an emulator project id. Set it to your real Firebase project id.`,
    );
  }
}

module.exports = { getConfig, assertRealFirebaseConfig };
