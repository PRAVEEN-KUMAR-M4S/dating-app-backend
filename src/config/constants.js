'use strict';

/** Firestore collection names. Only repositories use these. */
const COLLECTIONS = Object.freeze({
  USERS: 'users',
  PROFILES: 'profiles',
  SWIPES: 'swipes',
  DECISIONS: 'decisions',
  MATCHES: 'matches',
});

/** Allowed swipe decisions. */
const DECISIONS = Object.freeze({
  ACCEPT: 'accept',
  DECLINE: 'decline',
});

/** Minimum age for Kindred. */
const MIN_AGE = 18;

module.exports = { COLLECTIONS, DECISIONS, MIN_AGE };
