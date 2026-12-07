import { describe, it, expect } from 'vitest';
import { BookDeliverySchema } from '../firebase/functions/src/schemas/bookings.js';
import {
  generateTrackingNumber,
  isValidTrackingNumber,
  TRACKING_REGEX,
} from '../firebase/functions/src/utils/tracking.js';
import { validateTrackingNumber } from '../packages/shared/src/utils/trackingNumber.js';

const validBooking = {
  quoteId: 'quote-abc123',
  recipientName: 'Ada Lovelace',
  recipientPhone: '08012345678',
  paymentMethod: 'pay_on_delivery',
};

describe('Parcelo Phase 1 Step 5: bookDelivery Schema & Tracking', () => {
  describe('BookDeliverySchema', () => {
    it('accepts a valid booking payload', () => {
      const result = BookDeliverySchema.safeParse(validBooking);
      expect(result.success).toBe(true);
    });

    it('rejects client-injected price/route fields (.strict())', () => {
      const tampered = {
        ...validBooking,
        price: 100,
        distanceKm: 1,
        trackingNumber: 'TRK-HACKED0000',
      };
      expect(BookDeliverySchema.safeParse(tampered).success).toBe(false);
    });

    it('rejects invalid payment methods', () => {
      expect(
        BookDeliverySchema.safeParse({ ...validBooking, paymentMethod: 'crypto' }).success
      ).toBe(false);
    });

    it('rejects missing quoteId and short recipient names', () => {
      expect(BookDeliverySchema.safeParse({ ...validBooking, quoteId: '' }).success).toBe(false);
      expect(
        BookDeliverySchema.safeParse({ ...validBooking, recipientName: 'A' }).success
      ).toBe(false);
    });
  });

  describe('Server Tracking Number Generation', () => {
    it('generates canonical TRK- format matching the shared validator', () => {
      for (let i = 0; i < 50; i++) {
        const tn = generateTrackingNumber();
        expect(tn).toMatch(TRACKING_REGEX);
        expect(validateTrackingNumber(tn)).toBe(true);
        expect(isValidTrackingNumber(tn)).toBe(true);
      }
    });

    it('produces unique values across generations', () => {
      const set = new Set();
      for (let i = 0; i < 200; i++) set.add(generateTrackingNumber());
      expect(set.size).toBe(200);
    });
  });
});
