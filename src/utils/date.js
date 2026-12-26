'use strict';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a strict "YYYY-MM-DD" date string.
 * Returns { year, month, day } or null when the date is not valid.
 * Invalid calendar dates such as 2001-02-30 return null.
 */
function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_PATTERN.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** Full years between a parsed date of birth and `now`. Uses UTC. */
function calculateAge(dob, now = new Date()) {
  if (!dob) return null;
  let age = now.getUTCFullYear() - dob.year;
  const monthDiff = now.getUTCMonth() + 1 - dob.month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.day)) {
    age -= 1;
  }
  return age;
}

/** True when the person is at least `minAge` on `now`. */
function isAtLeastAge(dob, minAge, now = new Date()) {
  const age = calculateAge(dob, now);
  return age !== null && age >= minAge;
}

/** Format a Date as "YYYY-MM-DD" in UTC. */
function toIsoDate(date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Days between two Date values (whole days). */
function daysBetween(earlier, later) {
  return Math.floor((later.getTime() - earlier.getTime()) / MS_PER_DAY);
}

module.exports = { parseIsoDate, calculateAge, isAtLeastAge, toIsoDate, daysBetween };
