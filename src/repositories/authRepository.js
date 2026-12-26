'use strict';

/** Access to Firebase Auth accounts. Kept behind a repository so services
 * never call the Admin SDK directly. */
function createAuthRepository(auth) {
  return {
    /** Delete an Auth account. A missing account is treated as deleted. */
    async deleteUser(uid) {
      try {
        await auth.deleteUser(uid);
      } catch (error) {
        if (error && error.code === 'auth/user-not-found') return;
        throw error;
      }
    },
  };
}

module.exports = { createAuthRepository };
