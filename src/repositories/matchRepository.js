'use strict';

const { FieldValue } = require('firebase-admin/firestore');
const { COLLECTIONS } = require('../config/constants');

async function readDocument(ref, tx) {
  const snapshot = tx ? await tx.get(ref) : await ref.get();
  return snapshot.exists ? snapshot.data() : null;
}

/** Firestore access for matches/{sortedUidA_uidB}. */
function createMatchRepository(db) {
  const collection = () => db.collection(COLLECTIONS.MATCHES);

  return {
    /** Returns { users, createdAt } or null. */
    async getMatch(matchId, tx = null) {
      return readDocument(collection().doc(matchId), tx);
    },

    /** Create a match with a server timestamp. Caller checks that it is new. */
    async createMatch(matchId, users, tx = null) {
      const ref = collection().doc(matchId);
      const data = { users, createdAt: FieldValue.serverTimestamp() };
      if (tx) {
        tx.set(ref, data);
        return;
      }
      await ref.set(data);
    },

    /** All matches that contain `uid` in users[]. */
    async listForUser(uid) {
      const snapshot = await collection().where('users', 'array-contains', uid).get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    },
  };
}

module.exports = { createMatchRepository };
