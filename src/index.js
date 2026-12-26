'use strict';

const { getConfig, assertRealFirebaseConfig } = require('./config/env');
const { initializeFirebase } = require('./config/firebase');
const { createApp } = require('./app');

let config;
try {
  config = getConfig();
  assertRealFirebaseConfig(config);
  initializeFirebase();
} catch (error) {
  console.error(`[kindred-api] Startup failed: ${error && error.message ? error.message : error}`);
  process.exit(1);
}

const app = createApp();
const server = app.listen(config.port, config.host, () => {
  console.log(`Kindred API is listening on http://${config.host}:${config.port}`);
  console.log(`Using real Firebase project: ${config.projectId}`);
});

server.on('error', (error) => {
  console.error(`[kindred-api] Server failed: ${error && error.message ? error.message : error}`);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`[kindred-api] ${signal} received. Closing server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
