'use strict';

const { FieldValue } = require('firebase-admin/firestore');
const { COLLECTIONS } = require('../config/constants');
const { readDocument, writeDocument } = require('./firestoreHelpers');

/** Firestore access for matches/{sortedUidA_uidB}. */
function createMatchRepository(db) {
  const doc = (matchId) => db.collection(COLLECTIONS.MATCHES).doc(matchId);

  return {
    /** Returns { users, createdAt } or null. */
    getMatch(matchId, tx = null) {
      return readDocument(doc(matchId), tx);
    },

    /** Create a match with a server timestamp. */
    createMatch(matchId, users, tx = null) {
      return writeDocument(doc(matchId), { users, createdAt: FieldValue.serverTimestamp() }, tx);
    },

    /** All matches that contain `uid` in users[]. */
    async listForUser(uid) {
      const snapshot = await db.collection(COLLECTIONS.MATCHES).where('users', 'array-contains', uid).get();
      return snapshot.docs.map((item) => item.data());
    },
  };
}

module.exports = { createMatchRepository };
