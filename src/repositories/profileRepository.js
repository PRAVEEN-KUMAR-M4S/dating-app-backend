'use strict';

const { COLLECTIONS } = require('../config/constants');
const { readDocument, writeDocument, updateDocument } = require('./firestoreHelpers');

/** Firestore access for profiles/{uid}. */
function createProfileRepository(db) {
  const doc = (uid) => db.collection(COLLECTIONS.PROFILES).doc(uid);

  return {
    get(uid, tx = null) {
      return readDocument(doc(uid), tx);
    },

    /** Write the whole profile document. */
    set(uid, data, tx = null) {
      return writeDocument(doc(uid), data, tx);
    },

    /** Update only the age field. */
    updateAge(uid, age, tx = null) {
      return updateDocument(doc(uid), { age }, tx);
    },

    /** Update only the Cloudinary photo fields. */
    updatePhoto(uid, { secureUrl, publicId }, tx = null) {
      return updateDocument(
        doc(uid),
        { photoUrl: secureUrl, photoPublicId: publicId },
        tx,
      );
    },

    /** Read many profiles. Returns a Map of uid -> data. */
    async getMany(uids) {
      const unique = [...new Set(uids)];
      const result = new Map();
      for (let index = 0; index < unique.length; index += 300) {
        const refs = unique.slice(index, index + 300).map(doc);
        const snapshots = await db.getAll(...refs);
        snapshots.forEach((snapshot) => {
          if (snapshot.exists) result.set(snapshot.id, snapshot.data());
        });
      }
      return result;
    },
  };
}

module.exports = { createProfileRepository };
