'use strict';

const { COLLECTIONS } = require('../config/constants');

async function readDocument(ref, tx) {
  const snapshot = tx ? await tx.get(ref) : await ref.get();
  return snapshot.exists ? snapshot.data() : null;
}

/** Firestore access for profiles/{uid}. */
function createProfileRepository(db) {
  const collection = () => db.collection(COLLECTIONS.PROFILES);

  return {
    async get(uid, tx = null) {
      return readDocument(collection().doc(uid), tx);
    },

    /** Write the whole profile document. */
    async set(uid, data, tx = null) {
      const ref = collection().doc(uid);
      if (tx) {
        tx.set(ref, data);
        return;
      }
      await ref.set(data);
    },

    /** Update only the age field. */
    async updateAge(uid, age, tx = null) {
      const ref = collection().doc(uid);
      if (tx) {
        tx.update(ref, { age });
        return;
      }
      await ref.update({ age });
    },

    /** Read many profiles. Returns a Map of uid -> data. */
    async getMany(uids) {
      const unique = [...new Set(uids)];
      const result = new Map();
      for (let index = 0; index < unique.length; index += 300) {
        const chunk = unique.slice(index, index + 300);
        const snapshots = await db.getAll(...chunk.map((uid) => collection().doc(uid)));
        snapshots.forEach((snapshot) => {
          if (snapshot.exists) result.set(snapshot.id, snapshot.data());
        });
      }
      return result;
    },
  };
}

module.exports = { createProfileRepository };
