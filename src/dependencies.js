'use strict';

const { getDb, getFirebaseAuth } = require('./config/firebase');
const { createUserRepository } = require('./repositories/userRepository');
const { createProfileRepository } = require('./repositories/profileRepository');
const { createSwipeRepository } = require('./repositories/swipeRepository');
const { createMatchRepository } = require('./repositories/matchRepository');
const { createAuthRepository } = require('./repositories/authRepository');
const { createTransactionRepository } = require('./repositories/transactionRepository');
const { createSignupService } = require('./services/signupService');
const { createSwipeService } = require('./services/swipeService');
const { createMatchesService } = require('./services/matchesService');

/**
 * Wire repositories into services. Called on the first request so tests that
 * inject fakes never touch the Admin SDK.
 */
function createDependencies() {
  const db = getDb();
  const auth = getFirebaseAuth();

  const userRepository = createUserRepository(db);
  const profileRepository = createProfileRepository(db);
  const swipeRepository = createSwipeRepository(db);
  const matchRepository = createMatchRepository(db);
  const authRepository = createAuthRepository(auth);
  const transactionRepository = createTransactionRepository(db);

  return {
    services: {
      signup: createSignupService({
        userRepository,
        profileRepository,
        authRepository,
        transactionRepository,
      }),
      swipe: createSwipeService({
        profileRepository,
        swipeRepository,
        matchRepository,
        transactionRepository,
      }),
      matches: createMatchesService({
        matchesRepository: matchRepository,
        profileRepository,
      }),
    },
  };
}

module.exports = { createDependencies };
