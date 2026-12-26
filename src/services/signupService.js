'use strict';

const { MIN_AGE } = require('../config/constants');
const { parseIsoDate, calculateAge, toIsoDate } = require('../utils/date');
const { invalidArgument, failedPrecondition } = require('../utils/errors');

/**
 * Business rules for completing a signup.
 *
 * - A valid calendar date in "YYYY-MM-DD" form is required.
 * - The user must be at least 18 on the server date.
 * - An existing dob is never overwritten.
 * - users/{uid} and profiles/{uid} are created together in one transaction.
 * - An underage Auth account is deleted.
 */
function createSignupService({
  userRepository,
  profileRepository,
  authRepository,
  transactionRepository,
  now = () => new Date(),
}) {
  async function completeSignup({ uid, dob }) {
    const current = now();
    const today = toIsoDate(current);

    const outcome = await transactionRepository.run(async (tx) => {
      // ---- reads before writes ----
      const existingUser = await userRepository.get(uid, tx);
      const existingProfile = await profileRepository.get(uid, tx);

      const existingDob =
        existingUser && typeof existingUser.dob === 'string' && existingUser.dob.length > 0
          ? existingUser.dob.trim()
          : null;

      // An existing dob wins over the new input.
      const finalDob = existingDob !== null ? existingDob : dob.trim();

      const parsed = parseIsoDate(finalDob);
      if (!parsed) {
        throw invalidArgument('"dob" must be a valid date in YYYY-MM-DD format.');
      }
      if (finalDob > today) {
        throw invalidArgument('Date of birth cannot be in the future.');
      }

      const age = calculateAge(parsed, current);
      if (age < MIN_AGE) {
        // No writes happen. The Auth account is deleted after the transaction.
        return { underage: true };
      }

      // ---- writes ----
      if (existingDob === null) {
        await userRepository.set(
          uid,
          {
            fullName: existingUser && typeof existingUser.fullName === 'string' ? existingUser.fullName : '',
            dob: finalDob,
          },
          tx,
        );
      }

      if (!existingProfile) {
        await profileRepository.set(
          uid,
          {
            firstName: '',
            age,
            gender: '',
            city: '',
            bio: '',
            interests: [],
            photoUrl: '',
            profileComplete: false,
          },
          tx,
        );
      } else if (existingProfile.age !== age) {
        await profileRepository.updateAge(uid, age, tx);
      }

      return {
        underage: false,
        dob: finalDob,
        age,
        profileComplete: existingProfile?.profileComplete === true,
      };
    });

    if (outcome.underage) {
      await authRepository.deleteUser(uid);
      throw failedPrecondition('You must be at least 18 years old to use Kindred.');
    }

    return { uid, dob: outcome.dob, age: outcome.age, profileComplete: outcome.profileComplete };
  }

  return { completeSignup };
}

module.exports = { createSignupService };
