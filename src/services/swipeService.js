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
 * - Simultaneous accepts: after an accept that saw no reverse accept, a second
 *   transaction re-checks both decisions. If the other user accepted at the
 *   same time, the match is created here. The other user's call also re-checks,
 *   so at least one call creates the single match document.
 */
function createSwipeService({
  profileRepository,
  swipeRepository,
  matchRepository,
  transactionRepository,
}) {
  async function swipe({ uid, targetId, decision }) {
    if (typeof targetId !== 'string' || targetId.trim() === '') {
      throw invalidArgument('"targetId" must be a non-empty string.');
    }
    const cleanTargetId = targetId.trim();

    if (decision !== DECISIONS.ACCEPT && decision !== DECISIONS.DECLINE) {
      throw invalidArgument('"decision" must be "accept" or "decline".');
    }

    if (uid === cleanTargetId) {
      throw invalidArgument('You cannot swipe on your own profile.');
    }

    const matchId = buildMatchId(uid, cleanTargetId);

    const result = await transactionRepository.run(async (tx) => {
      // ---- reads before writes ----
      const myProfile = await profileRepository.get(uid, tx);
      const targetProfile = await profileRepository.get(cleanTargetId, tx);
      const existingDecision = await swipeRepository.getDecision(uid, cleanTargetId, tx);
      const reverseDecision = await swipeRepository.getDecision(cleanTargetId, uid, tx);
      const existingMatch = await matchRepository.getMatch(matchId, tx);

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

      if (!myProfile || myProfile.profileComplete !== true) {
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

      let matched = false;
      const bothAccepted = decision === DECISIONS.ACCEPT && reverseDecision !== null && reverseDecision.decision === DECISIONS.ACCEPT;
      if (bothAccepted) {
        matched = true;
        if (existingMatch === null) {
          await matchRepository.createMatch(matchId, buildMatchUsers(uid, cleanTargetId), tx);
        }
      }

      return {
        decision,
        alreadyDecided: false,
        matched,
        matchId: matched ? matchId : null,
      };
    });

    // An accept that did not see the other accept yet may be racing with it.
    // Re-check both decisions and create the match when both accepted.
    if (result.alreadyDecided || result.decision !== DECISIONS.ACCEPT || result.matched) {
      return result;
    }

    const reconciled = await transactionRepository.run(async (tx) => {
      const myDecision = await swipeRepository.getDecision(uid, cleanTargetId, tx);
      const reverseDecision = await swipeRepository.getDecision(cleanTargetId, uid, tx);
      const existingMatch = await matchRepository.getMatch(matchId, tx);

      const bothAccepted =
        myDecision !== null &&
        myDecision.decision === DECISIONS.ACCEPT &&
        reverseDecision !== null &&
        reverseDecision.decision === DECISIONS.ACCEPT;

      if (!bothAccepted) return { matched: false };
      if (existingMatch === null) {
        await matchRepository.createMatch(matchId, buildMatchUsers(uid, cleanTargetId), tx);
      }
      return { matched: true };
    });

    return {
      ...result,
      matched: reconciled.matched,
      matchId: reconciled.matched ? matchId : null,
    };
  }

  return { swipe };
}

module.exports = { createSwipeService };
