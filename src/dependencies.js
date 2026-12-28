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
const { createCloudinaryService } = require('./services/cloudinaryService');

/** Wire repositories into services. */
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
      matchRepository,
      profileRepository,
    }),
    cloudinary: createCloudinaryService({ profileRepository }),
  };
}

module.exports = { createDependencies };
