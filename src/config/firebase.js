'use strict';

const { getApps, initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getConfig } = require('./env');

/** Initialize the Firebase Admin app once. */
function initializeFirebase() {
  if (getApps().length > 0) return getApps()[0];

  const { projectId } = getConfig();
  const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  return initializeApp({ credential: cert(keyFile), projectId });
}

function getDb() {
  initializeFirebase();
  return getFirestore();
}

function getFirebaseAuth() {
  initializeFirebase();
  return getAuth();
}

module.exports = { initializeFirebase, getDb, getFirebaseAuth };