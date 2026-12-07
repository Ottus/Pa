/**
 * @notice Server-Side Tracking Number Generation
 * @dev Uses crypto.randomInt for unbiased cryptographic randomness.
 * Format: TRK- + 10 characters from an unambiguous alphabet (~50 bits entropy).
 * Alphabet omits ambiguous characters: 0, O, 1, I.
 */
import { randomInt } from 'node:crypto';

export const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TRACKING_REGEX = /^TRK-[A-HJ-NP-Z2-9]{10}$/;

/**
 * @notice Generates a canonical tracking number server-side
 * @return {string} e.g. "TRK-9X4KM2P7WQ"
 */
export function generateTrackingNumber() {
  let suffix = '';
  for (let i = 0; i < 10; i++) {
    suffix += TRACKING_ALPHABET[randomInt(0, TRACKING_ALPHABET.length)];
  }
  return `TRK-${suffix}`;
}

/**
 * @notice Validates a tracking number against the canonical format
 * @param {string} trackingNumber
 * @return {boolean}
 */
export function isValidTrackingNumber(trackingNumber) {
  if (!trackingNumber || typeof trackingNumber !== 'string') return false;
  return TRACKING_REGEX.test(trackingNumber.trim().toUpperCase());
}
