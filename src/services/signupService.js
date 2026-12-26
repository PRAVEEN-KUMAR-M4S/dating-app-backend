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
    const today = toIsoDate(now());

    const outcome = await transactionRepository.run(async (tx) => {
      // ---- reads before writes ----
      const existingUser = await userRepository.get(uid, tx);
      const existingProfile = await profileRepository.get(uid, tx);

      const existingDob =
        existingUser && typeof existingUser.dob === 'string' && existingUser.dob.length > 0
          ? existingUser.dob
          : null;

      // Never overwrite an existing dob: it wins over the new input.
      const effectiveDob = existingDob !== null ? existingDob : dob;

      const parsed = parseIsoDate(effectiveDob);
      if (!parsed) {
        throw invalidArgument('"dob" must be a valid date in YYYY-MM-DD format.');
      }

      const normalizedDob = toIsoDate(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)));
      if (normalizedDob > today) {
        throw invalidArgument('Date of birth cannot be in the future.');
      }

      const age = calculateAge(parsed, now());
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
            dob: normalizedDob,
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
        dob: normalizedDob,
        age,
        profileComplete: Boolean(existingProfile && existingProfile.profileComplete === true),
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
