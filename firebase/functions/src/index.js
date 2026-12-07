/**
 * @notice Parcelo Cloud Functions Entry Point
 * @dev Callable Cloud Functions for Parcelo Logistics Platform.
 * Security Rules:
 * 1. Authenticate caller (throw unauthenticated if null)
 * 2. Authorize role (check request.auth.token.role)
 * 3. Validate input with Zod .strict() (reject unknown fields and bounds)
 * 4. Server-side calculations (price, tracking numbers, status transitions)
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { GetQuoteSchema } from './schemas/quotes.js';
import { BookDeliverySchema } from './schemas/bookings.js';
import { estimateRoadDistance, calculatePrice } from './services/pricing.js';
import { generateTrackingNumber } from './utils/tracking.js';

// Initialize Firebase Admin SDK
initializeApp();

/**
 * @notice getQuote Callable Cloud Function
 * @dev Computes canonical delivery quote, enforces 15-minute expiration, and binds quote to customer.
 */
export const getQuote = onCall(async (request) => {
  // 1. Authenticate
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required to generate a delivery quote.');
  }

  // 2. Validate input schema with Zod (.strict() rejects unknown fields)
  const validation = GetQuoteSchema.safeParse(request.data);
  if (!validation.success) {
    throw new HttpsError(
      'invalid-argument',
      'Invalid quote parameters.',
      validation.error.flatten()
    );
  }

  const { pickup, dropoff, weightKg, size } = validation.data;

  // 3. Server-side distance and price computation
  const distanceKm = estimateRoadDistance(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
  const price = calculatePrice({ distanceKm, weightKg, size });

  // 4. Expiration timestamp (strictly 15 minutes from creation)
  const expiresAtMs = Date.now() + 15 * 60 * 1000;
  const expiresAtIso = new Date(expiresAtMs).toISOString();

  // 5. Persist single-use quote in Firestore
  const db = getFirestore();
  const quoteRef = db.collection('quotes').doc();

  await quoteRef.set({
    customerId: request.auth.uid,
    pickup,
    dropoff,
    distanceKm,
    weightKg,
    size,
    price,
    expiresAt: expiresAtIso,
    used: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  // 6. Return minimal quote data to client
  return {
    quoteId: quoteRef.id,
    price,
    distanceKm,
    weightKg,
    size,
    expiresAt: expiresAtIso,
  };
});

/**
 * @notice registerCustomer Callable Cloud Function
 * @dev Secure registration endpoint ensuring public signups strictly receive the 'customer' custom claim.
 */
export const registerCustomer = onCall(async (request) => {
  const RegisterSchema = z
    .object({
      email: z.string().trim().email(),
      password: z.string().min(8),
      name: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(7).max(20),
    })
    .strict();

  const validation = RegisterSchema.safeParse(request.data);
  if (!validation.success) {
    throw new HttpsError('invalid-argument', 'Invalid registration parameters.', validation.error.flatten());
  }

  const { email, password, name, phone } = validation.data;
  const authAdmin = getAuth();
  const db = getFirestore();

  try {
    // 1. Create user in Firebase Auth
    const userRecord = await authAdmin.createUser({
      email,
      password,
      displayName: name,
    });

    // 2. Assign custom claim strictly as 'customer'
    await authAdmin.setCustomUserClaims(userRecord.uid, { role: 'customer' });

    // 3. Create display profile document in Firestore
    await db.collection('users').doc(userRecord.uid).set({
      name,
      email,
      phone,
      role: 'customer',
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
      role: 'customer',
    };
  } catch (err) {
    console.error('[registerCustomer Error]', err);
    throw new HttpsError('already-exists', err.message || 'User creation failed.');
  }
});

/**
 * @notice setUserRole Callable Cloud Function (Admin Only)
 * @dev Allows authorized administrators to provision or update staff roles.
 */
export const setUserRole = onCall(async (request) => {
  // Check admin authorization
  if (!request.auth || request.auth.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Only administrators can modify roles.');
  }

  const SetRoleSchema = z
    .object({
      targetUid: z.string().min(1),
      role: z.enum(['customer', 'admin', 'dispatcher', 'driver']),
    })
    .strict();

  const validation = SetRoleSchema.safeParse(request.data);
  if (!validation.success) {
    throw new HttpsError('invalid-argument', 'Invalid role parameters.', validation.error.flatten());
  }

  const { targetUid, role } = validation.data;
  const authAdmin = getAuth();
  const db = getFirestore();

  await authAdmin.setCustomUserClaims(targetUid, { role });
  await authAdmin.revokeRefreshTokens(targetUid);

  await db.collection('users').doc(targetUid).set(
    {
      role,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { success: true, targetUid, role };
});

/**
 * @notice bookDelivery Callable Cloud Function
 * @dev Atomically consumes a single-use quote and creates the order,
 * shipment, initial timeline event, and zero-PII public tracking document
 * inside one Firestore transaction. Price and routing data are read back
 * from the quote document — never trusted from the client.
 */
export const bookDelivery = onCall(async (request) => {
  // 1. Authenticate
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required to book a delivery.');
  }

  // 2. Authorize: customers (and legacy users without a role claim) may book;
  //    staff roles (admin/dispatcher/driver) may not place customer orders.
  const role = request.auth.token.role;
  if (role && role !== 'customer') {
    throw new HttpsError('permission-denied', 'Only customer accounts can book deliveries.');
  }

  // 3. Validate input schema with Zod (.strict() rejects unknown fields)
  const validation = BookDeliverySchema.safeParse(request.data);
  if (!validation.success) {
    throw new HttpsError(
      'invalid-argument',
      'Invalid booking parameters.',
      validation.error.flatten()
    );
  }

  const { quoteId, recipientName, recipientPhone, recipientAddress, notes, paymentMethod } =
    validation.data;

  const db = getFirestore();
  const quoteRef = db.collection('quotes').doc(quoteId);

  // 4. Transaction: consume quote + create order/shipment/tracking docs.
  //    Tracking numbers are regenerated on the (astronomically rare) collision.
  const TRACKING_COLLISION = 'TRACKING_NUMBER_COLLISION';
  let booking = null;

  for (let attempt = 0; attempt < 5 && !booking; attempt++) {
    const trackingNumber = generateTrackingNumber();

    try {
      booking = await db.runTransaction(async (tx) => {
        // 4a. Read and validate the quote
        const quoteSnap = await tx.get(quoteRef);
        if (!quoteSnap.exists) {
          throw new HttpsError('not-found', 'Quote not found. Please request a new quote.');
        }
        const quote = quoteSnap.data();

        if (quote.customerId !== request.auth.uid) {
          throw new HttpsError('permission-denied', 'This quote belongs to another account.');
        }
        if (quote.used) {
          throw new HttpsError(
            'failed-precondition',
            'This quote has already been used to place an order.'
          );
        }
        const expiresAtMs = quote.expiresAt ? new Date(quote.expiresAt).getTime() : 0;
        if (!expiresAtMs || expiresAtMs <= Date.now()) {
          throw new HttpsError(
            'failed-precondition',
            'This quote has expired. Please request a new quote.'
          );
        }

        // 4b. Guarantee tracking number uniqueness
        const publicRef = db.collection('publicTracking').doc(trackingNumber);
        const publicSnap = await tx.get(publicRef);
        if (publicSnap.exists) {
          throw new Error(TRACKING_COLLISION);
        }

        // 4c. Create documents
        const orderRef = db.collection('orders').doc();
        const shipmentRef = db.collection('shipments').doc();
        const now = FieldValue.serverTimestamp();

        const orderData = {
          customerId: request.auth.uid,
          quoteId,
          trackingNumber,
          status: 'placed',
          paymentStatus: 'unpaid',
          paymentMethod,
          recipientName,
          recipientPhone,
          recipientAddress: recipientAddress || null,
          notes: notes || null,
          pickup: quote.pickup,
          dropoff: quote.dropoff,
          distanceKm: quote.distanceKm,
          weightKg: quote.weightKg,
          size: quote.size,
          price: quote.price,
          createdAt: now,
          updatedAt: now,
        };

        const shipmentData = {
          orderId: orderRef.id,
          quoteId,
          trackingNumber,
          customerId: request.auth.uid,
          status: 'Pending',
          paymentStatus: 'unpaid',
          paymentMethod,
          pickup: quote.pickup,
          dropoff: quote.dropoff,
          distanceKm: quote.distanceKm,
          weightKg: quote.weightKg,
          size: quote.size,
          price: quote.price,
          recipientName,
          recipientPhone,
          recipientAddress: recipientAddress || null,
          notes: notes || null,
          createdAt: now,
          updatedAt: now,
        };

        // Zero-PII public projection: status only, no names/phones/addresses.
        const publicData = {
          status: 'Pending',
          orderPlacedAt: now,
          updatedAt: now,
        };

        const eventData = {
          status: 'Pending',
          note: 'Order placed and confirmed',
          createdAt: now,
        };

        tx.set(orderRef, orderData);
        tx.set(shipmentRef, shipmentData);
        tx.set(publicRef, publicData);
        tx.set(shipmentRef.collection('events').doc(), eventData);
        tx.update(quoteRef, { used: true, usedAt: now, orderId: orderRef.id });

        return {
          orderId: orderRef.id,
          shipmentId: shipmentRef.id,
          trackingNumber,
          status: 'placed',
          price: quote.price,
          distanceKm: quote.distanceKm,
        };
      });
    } catch (err) {
      if (err.message === TRACKING_COLLISION) continue;
      throw err;
    }
  }

  if (!booking) {
    throw new HttpsError('internal', 'Failed to allocate a unique tracking number. Please retry.');
  }

  return booking;
});

// Placeholders for Steps 7 & 8 (cancelOrder, setPaymentStatus, updateShipmentStatus, saveProof)
export const cancelOrder = async () => ({ message: 'Step 7' });
export const setPaymentStatus = async () => ({ message: 'Step 8' });
export const updateShipmentStatus = async () => ({ message: 'Step 8' });
export const saveProof = async () => ({ message: 'Step 8' });
