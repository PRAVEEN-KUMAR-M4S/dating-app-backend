'use strict';

const { FieldValue } = require('firebase-admin/firestore');
const { COLLECTIONS } = require('../config/constants');

async function readDocument(ref, tx) {
  const snapshot = tx ? await tx.get(ref) : await ref.get();
  return snapshot.exists ? snapshot.data() : null;
}

/** Firestore access for swipes/{uid}/decisions/{targetId}. */
function createSwipeRepository(db) {
  const decisionRef = (uid, targetId) =>
    db
      .collection(COLLECTIONS.SWIPES)
      .doc(uid)
      .collection(COLLECTIONS.DECISIONS)
      .doc(targetId);

  return {
    /** Returns { decision, createdAt } or null. */
    async getDecision(uid, targetId, tx = null) {
      return readDocument(decisionRef(uid, targetId), tx);
    },

    /** Write a decision with a server timestamp. */
    async setDecision(uid, targetId, decision, tx = null) {
      const ref = decisionRef(uid, targetId);
      const data = { decision, createdAt: FieldValue.serverTimestamp() };
      if (tx) {
        tx.set(ref, data);
        return;
      }
      await ref.set(data);
    },
  };
}

module.exports = { createSwipeRepository };
