'use strict';

const { FieldValue } = require('firebase-admin/firestore');
const { COLLECTIONS } = require('../config/constants');
const { readDocument, writeDocument } = require('./firestoreHelpers');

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
    getDecision(uid, targetId, tx = null) {
      return readDocument(decisionRef(uid, targetId), tx);
    },

    /** Write a decision with a server timestamp. */
    setDecision(uid, targetId, decision, tx = null) {
      return writeDocument(decisionRef(uid, targetId), { decision, createdAt: FieldValue.serverTimestamp() }, tx);
    },
  };
}

module.exports = { createSwipeRepository };
