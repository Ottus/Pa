/**
 * @notice Customer Delivery Booking API
 * @dev Live mode calls the getQuote / bookDelivery callable Cloud Functions.
 * Demo mode (no Firebase credentials) computes quotes locally with the shared
 * pricing engine and keeps single-use quotes in memory so the booking flow
 * exercises the exact same contract as production.
 */
import { httpsCallable } from 'firebase/functions';
import {
  functions,
  isFirebaseConfigured,
} from '@parcelo/shared/firebase/firebaseApp.js';
import {
  estimateRoadDistance,
  calculatePrice,
} from '@parcelo/shared/utils/pricing.js';
import { generateClientMockTrackingNumber } from '@parcelo/shared/utils/trackingNumber.js';

// In-memory single-use quote store for demo mode (mirrors Firestore `quotes` docs)
const demoQuotes = new Map();

function demoQuote(payload) {
  const { pickup, dropoff, weightKg, size } = payload;
  const distanceKm = estimateRoadDistance(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
  const price = calculatePrice({ distanceKm, weightKg, size });
  const quoteId = `demo-quote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  demoQuotes.set(quoteId, {
    customerId: 'demo-user',
    pickup,
    dropoff,
    distanceKm,
    weightKg,
    size,
    price,
    expiresAt,
    used: false,
  });

  return { quoteId, price, distanceKm, weightKg, size, expiresAt };
}

/**
 * @notice Requests a delivery quote (live callable or demo computation)
 * @param {Object} payload { pickup:{address,lat,lng}, dropoff:{...}, weightKg, size }
 * @return {Promise<Object>} { quoteId, price, distanceKm, weightKg, size, expiresAt }
 */
export async function getQuote(payload) {
  if (!isFirebaseConfigured) {
    return demoQuote(payload);
  }
  const callable = httpsCallable(functions, 'getQuote');
  const result = await callable(payload);
  return result.data;
}

/**
 * @notice Books a delivery against a previously issued quote
 * @param {Object} payload { quoteId, recipientName, recipientPhone, recipientAddress?, notes?, paymentMethod }
 * @return {Promise<Object>} { orderId, shipmentId, trackingNumber, status, price, distanceKm }
 */
export async function bookDelivery(payload) {
  if (!isFirebaseConfigured) {
    const quote = demoQuotes.get(payload.quoteId);
    if (!quote) {
      const err = new Error('Quote not found. Please request a new quote.');
      err.code = 'not-found';
      throw err;
    }
    if (quote.used) {
      const err = new Error('This quote has already been used to place an order.');
      err.code = 'failed-precondition';
      throw err;
    }
    if (new Date(quote.expiresAt).getTime() <= Date.now()) {
      const err = new Error('This quote has expired. Please request a new quote.');
      err.code = 'failed-precondition';
      throw err;
    }

    quote.used = true;
    const trackingNumber = generateClientMockTrackingNumber();
    return {
      orderId: `demo-order-${Date.now()}`,
      shipmentId: `demo-shipment-${Date.now()}`,
      trackingNumber,
      status: 'placed',
      price: quote.price,
      distanceKm: quote.distanceKm,
    };
  }

  const callable = httpsCallable(functions, 'bookDelivery');
  const result = await callable(payload);
  return result.data;
}
