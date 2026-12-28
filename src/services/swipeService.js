'use strict';

const { DECISIONS } = require('../config/constants');
const { buildMatchId, buildMatchUsers } = require('../utils/ids');
const { invalidArgument, failedPrecondition, notFound } = require('../utils/errors');

/**
 * Business rules for a swipe decision.
 *
 * - No self-swipes.
 * - Both profiles must exist and be complete.
 * - One transaction: every read happens before any write.
 * - An existing decision is returned unchanged (double taps are safe).
 * - A match is created once, only when both users accepted. The match id is
 *   derived from the sorted uid pair, so two accepts converge on the same
 *   document.
 * - Simultaneous accepts are safe with one transaction: each accept reads the
 *   other user's decision document and writes its own. Firestore commits one
 *   first; the other retries, sees the reverse accept, and creates the match.
 */
function createSwipeService({
  profileRepository,
  swipeRepository,
  matchRepository,
  transactionRepository,
}) {
  async function swipe({ uid, targetId, decision }) {
    const cleanTargetId = typeof targetId === 'string' ? targetId.trim() : '';
    if (
      cleanTargetId === '' ||
      cleanTargetId.includes('/') ||
      cleanTargetId === '.' ||
      cleanTargetId === '..'
    ) {
      throw invalidArgument('"targetId" must be a valid profile id.');
    }
    if (decision !== DECISIONS.ACCEPT && decision !== DECISIONS.DECLINE) {
      throw invalidArgument('"decision" must be "accept" or "decline".');
    }
    if (uid === cleanTargetId) {
      throw invalidArgument('You cannot swipe on your own profile.');
    }

    const matchId = buildMatchId(uid, cleanTargetId);
    const matchUsers = buildMatchUsers(uid, cleanTargetId);

    return transactionRepository.run(async (tx) => {
      // ---- reads ----
      const [myProfile, targetProfile, existingDecision, reverseDecision, existingMatch] =
        await Promise.all([
          profileRepository.get(uid, tx),
          profileRepository.get(cleanTargetId, tx),
          swipeRepository.getDecision(uid, cleanTargetId, tx),
          swipeRepository.getDecision(cleanTargetId, uid, tx),
          matchRepository.getMatch(matchId, tx),
        ]);

      // Why: a double tap must not change the stored answer or create a
      // second match. Return what is already stored.
      if (existingDecision) {
        return {
          decision: existingDecision.decision,
          alreadyDecided: true,
          matched: existingMatch !== null,
          matchId: existingMatch !== null ? matchId : null,
        };
      }

      if (myProfile?.profileComplete !== true) {
        throw failedPrecondition('Complete your profile before swiping.');
      }
      if (!targetProfile) {
        throw notFound('Profile not found.');
      }
      if (targetProfile.profileComplete !== true) {
        throw failedPrecondition('This profile is not complete.');
      }

      // ---- writes ----
      await swipeRepository.setDecision(uid, cleanTargetId, decision, tx);

      const matched =
        decision === DECISIONS.ACCEPT && reverseDecision?.decision === DECISIONS.ACCEPT;
      if (matched && existingMatch === null) {
        await matchRepository.createMatch(matchId, matchUsers, tx);
      }

      return {
        decision,
        alreadyDecided: false,
        matched,
        matchId: matched ? matchId : null,
      };
    });
  }

  return { swipe };
}

module.exports = { createSwipeService };
