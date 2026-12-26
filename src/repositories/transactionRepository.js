'use strict';

/**
 * Runs a Firestore transaction. Services pass a callback that receives the
 * transaction handle and use the other repositories' transaction-aware
 * methods to read before writing.
 */
function createTransactionRepository(db) {
  return {
    run(work) {
      return db.runTransaction(work);
    },
  };
}

module.exports = { createTransactionRepository };
