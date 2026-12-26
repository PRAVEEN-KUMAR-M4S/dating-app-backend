'use strict';

/** Read one document. Uses the transaction when `tx` is given. */
async function readDocument(ref, tx = null) {
  const snapshot = tx ? await tx.get(ref) : await ref.get();
  return snapshot.exists ? snapshot.data() : null;
}

/** Write a whole document. Uses the transaction when `tx` is given. */
async function writeDocument(ref, data, tx = null) {
  if (tx) {
    tx.set(ref, data);
    return;
  }
  await ref.set(data);
}

/** Update some fields of a document. Uses the transaction when `tx` is given. */
async function updateDocument(ref, data, tx = null) {
  if (tx) {
    tx.update(ref, data);
    return;
  }
  await ref.update(data);
}

module.exports = { readDocument, writeDocument, updateDocument };
