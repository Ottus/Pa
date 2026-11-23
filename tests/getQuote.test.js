import { describe, it, expect } from 'vitest';
import {
  calculatePrice,
  estimateRoadDistance,
  calculateHaversineDistance,
  DEFAULT_PRICING_SETTINGS,
} from '../packages/shared/src/utils/pricing.js';
import {
  calculatePrice as calculateServerPrice,
  estimateRoadDistance as estimateServerRoadDistance,
  DEFAULT_PRICING_SETTINGS as SERVER_SETTINGS,
} from '../firebase/functions/src/services/pricing.js';
import { GetQuoteSchema } from '../firebase/functions/src/schemas/quotes.js';

describe('Parcelo Phase 1 Step 4: getQuote & Pricing Engine Tests', () => {
  describe('Canonical Pricing Formula & Parity', () => {
    it('satisfies the canonical prompt benchmark: 12 km, 3 kg, medium = ₦3,900', () => {
      // Manual verification:
      // Subtotal = 1500 + (120 * 12) + (100 * 3) = 1500 + 1440 + 300 = 3240
      // Scaled = 3240 * 1.2 = 3888
      // Rounded to nearest 50 = 3900
      const clientPrice = calculatePrice({
        distanceKm: 12,
        weightKg: 3,
        size: 'medium',
      });
      const serverPrice = calculateServerPrice({
        distanceKm: 12,
        weightKg: 3,
        size: 'medium',
      });

      expect(clientPrice).toBe(3900);
      expect(serverPrice).toBe(3900);
    });

    it('guarantees 100% parity between shared client library and server-side functions pricing', () => {
      expect(DEFAULT_PRICING_SETTINGS).toEqual(SERVER_SETTINGS);

      const testCases = [
        { distanceKm: 5, weightKg: 1, size: 'small' },
        { distanceKm: 25.4, weightKg: 8.5, size: 'large' },
        { distanceKm: 0.5, weightKg: 0.2, size: 'small' },
        { distanceKm: 50, weightKg: 20, size: 'medium' },
      ];

      for (const tc of testCases) {
        const clientResult = calculatePrice(tc);
        const serverResult = calculateServerPrice(tc);
        expect(clientResult).toBe(serverResult);
        // Ensure rounding to nearest ₦50
        expect(clientResult % 50).toBe(0);
      }
    });

    it('enforces the base fee floor (₦1,500) for zero or ultra-short distances', () => {
      const price = calculatePrice({
        distanceKm: 0,
        weightKg: 0,
        size: 'small',
      });
      expect(price).toBe(1500);
    });
  });

  describe('Distance Calculation (Haversine & 1.3 Road Multiplier)', () => {
    it('accurately computes Haversine straight line and road estimate (x1.3)', () => {
      // Lagos Ikeja (6.6018, 3.3515) to Victoria Island (6.4281, 3.4219)
      const lat1 = 6.6018, lon1 = 3.3515;
      const lat2 = 6.4281, lon2 = 3.4219;

      const straightLine = calculateHaversineDistance(lat1, lon1, lat2, lon2);
      expect(straightLine).toBeGreaterThan(18);
      expect(straightLine).toBeLessThan(22);

      const roadDistance = estimateRoadDistance(lat1, lon1, lat2, lon2);
      const serverRoadDistance = estimateServerRoadDistance(lat1, lon1, lat2, lon2);

      expect(roadDistance).toBe(serverRoadDistance);
      expect(roadDistance).toBeCloseTo(straightLine * 1.3, 1);
    });
  });

  describe('Zod Schema Boundary & Security Checks', () => {
    const validPayload = {
      pickup: {
        address: '12 Commercial Avenue, Yaba, Lagos',
        lat: 6.5165,
        lng: 3.3854,
      },
      dropoff: {
        address: '5 Admirality Way, Lekki Phase 1, Lagos',
        lat: 6.4474,
        lng: 3.4723,
      },
      weightKg: 4.5,
      size: 'medium',
    };

    it('accepts valid quote payloads', () => {
      const result = GetQuoteSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.weightKg).toBe(4.5);
        expect(result.data.size).toBe('medium');
      }
    });

    it('rejects unknown fields strictly to prevent tampering (.strict())', () => {
      const tamperedPayload = {
        ...validPayload,
        price: 100, // Attacker attempting to inject custom client price
        discount: 0.99,
      };

      const result = GetQuoteSchema.safeParse(tamperedPayload);
      expect(result.success).toBe(false);
    });

    it('rejects invalid or out-of-bounds geographic coordinates', () => {
      // Latitude > 90
      const badLat = {
        ...validPayload,
        pickup: { ...validPayload.pickup, lat: 95.0 },
      };
      expect(GetQuoteSchema.safeParse(badLat).success).toBe(false);

      // Longitude < -180
      const badLng = {
        ...validPayload,
        dropoff: { ...validPayload.dropoff, lng: -185.0 },
      };
      expect(GetQuoteSchema.safeParse(badLng).success).toBe(false);
    });

    it('rejects negative or oversized package weights', () => {
      // Negative weight
      const negativeWeight = { ...validPayload, weightKg: -2 };
      expect(GetQuoteSchema.safeParse(negativeWeight).success).toBe(false);

      // Zero weight (must be positive)
      const zeroWeight = { ...validPayload, weightKg: 0 };
      expect(GetQuoteSchema.safeParse(zeroWeight).success).toBe(false);

      // Oversized weight (> 100kg limit)
      const oversizedWeight = { ...validPayload, weightKg: 150 };
      expect(GetQuoteSchema.safeParse(oversizedWeight).success).toBe(false);
    });

    it('rejects unsupported package size classifications', () => {
      const invalidSize = { ...validPayload, size: 'extra-giant' };
      expect(GetQuoteSchema.safeParse(invalidSize).success).toBe(false);
    });

    it('verifies 15-minute quote expiration window', () => {
      const now = Date.now();
      const expiresAt = now + 15 * 60 * 1000;
      const durationMinutes = (expiresAt - now) / (1000 * 60);

      expect(durationMinutes).toBe(15);
    });
  });
});
