'use strict';

/** Convert a Firestore Timestamp or Date to ISO 8601. */
function toIsoString(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return null;
}

/** Presentation data for the matches list. */
function createMatchesService({ matchRepository, profileRepository }) {
  async function listMatches(uid) {
    if (typeof uid !== 'string' || uid === '') return [];

    const matches = await matchRepository.listForUser(uid);
    if (matches.length === 0) return [];

    const seen = new Set();
    const others = [];
    for (const match of matches) {
      const users = Array.isArray(match.users) ? match.users : [];
      if (users.length !== 2 || !users.includes(uid)) continue;
      const otherUid = users[0] === uid ? users[1] : users[0];
      if (typeof otherUid !== 'string' || otherUid === '' || otherUid === uid) continue;
      if (seen.has(otherUid)) continue;
      seen.add(otherUid);
      others.push({ otherUid, matchedAt: match.createdAt });
    }
    if (others.length === 0) return [];

    const profiles = await profileRepository.getMany(others.map((row) => row.otherUid));

    const result = [];
    for (const { otherUid, matchedAt } of others) {
      const profile = profiles.get(otherUid);
      if (!profile) continue;
      result.push({
        uid: otherUid,
        firstName: typeof profile.firstName === 'string' ? profile.firstName : '',
        age: typeof profile.age === 'number' ? profile.age : null,
        city: typeof profile.city === 'string' ? profile.city : '',
        imageUrl: typeof profile.photoUrl === 'string' ? profile.photoUrl : '',
        matchedAt: toIsoString(matchedAt),
      });
    }

    result.sort((a, b) => (b.matchedAt || '').localeCompare(a.matchedAt || ''));
    return result;
  }

  return { listMatches };
}

module.exports = { createMatchesService };
