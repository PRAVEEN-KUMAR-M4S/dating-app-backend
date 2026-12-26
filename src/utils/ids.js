'use strict';

/**
 * Return the two user ids in a stable order.
 * The match document id and users[] always use this order.
 */
function buildMatchUsers(uidA, uidB) {
  return [uidA, uidB].sort();
}

/** Match document id for two users: "<sortedUidA>_<sortedUidB>". */
function buildMatchId(uidA, uidB) {
  const [first, second] = buildMatchUsers(uidA, uidB);
  return `${first}_${second}`;
}

module.exports = { buildMatchUsers, buildMatchId };
