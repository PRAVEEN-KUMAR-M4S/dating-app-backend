'use strict';

const { COLLECTIONS } = require('../config/constants');
const { readDocument, writeDocument } = require('./firestoreHelpers');

/** Firestore access for users/{uid} (private data: fullName, dob). */
function createUserRepository(db) {
  const doc = (uid) => db.collection(COLLECTIONS.USERS).doc(uid);

  return {
    get(uid, tx = null) {
      return readDocument(doc(uid), tx);
    },

    /** Write the whole user document. */
    set(uid, data, tx = null) {
      return writeDocument(doc(uid), data, tx);
    },
  };
}

module.exports = { createUserRepository };
