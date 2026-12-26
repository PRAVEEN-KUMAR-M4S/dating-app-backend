'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { getApps, initializeApp, applicationDefault, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth: getAdminAuth } = require('firebase-admin/auth');
const { getConfig } = require('./env');

/**
 * Load the Admin SDK credential for a real Firebase project.
 * 1. FIREBASE_SERVICE_ACCOUNT_JSON: the service account JSON in one env value.
 * 2. GOOGLE_APPLICATION_CREDENTIALS: path to the service account JSON file.
 * 3. Application Default Credentials (for example a Google Cloud runtime).
 */
function loadCredential() {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson && inlineJson.trim() !== '') {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(inlineJson);
    } catch (error) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the full service account key as one JSON value.');
    }
    return cert(serviceAccount);
  }

  const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyFile && keyFile.trim() !== '') {
    const resolved = path.resolve(keyFile.trim());
    if (!fs.existsSync(resolved)) {
      throw new Error(
        `Service account key file not found: ${resolved}. Download a new private key from Firebase Console > Project settings > Service accounts, save it outside Git, and update GOOGLE_APPLICATION_CREDENTIALS.`,
      );
    }
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    } catch (error) {
      throw new Error(`Service account key file is not valid JSON: ${resolved}`);
    }
    return cert(serviceAccount);
  }

  return applicationDefault();
}

/**
 * Initialize the default Admin SDK app once for the real Firebase project.
 */
function initializeFirebase() {
  const existing = getApps().find((app) => app.name === '[DEFAULT]');
  if (existing) return existing;
  const { projectId } = getConfig();
  return initializeApp({ credential: loadCredential(), projectId });
}

function getDb() {
  initializeFirebase();
  return getFirestore();
}

function getFirebaseAuth() {
  initializeFirebase();
  return getAdminAuth();
}

module.exports = { initializeFirebase, getDb, getFirebaseAuth };
