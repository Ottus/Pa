/**
 * @notice Zod Validation Schemas for Bookings
 * @dev bookDelivery accepts ONLY customer-supplied fulfillment fields.
 * Pickup/dropoff/weight/size/price are never trusted from the client —
 * they are read back from the server-issued quote document inside a transaction.
 */
import { z } from 'zod';

export const BookDeliverySchema = z
  .object({
    quoteId: z.string().trim().min(1).max(128),
    recipientName: z.string().trim().min(2).max(100),
    recipientPhone: z.string().trim().min(7).max(20),
    recipientAddress: z.string().trim().max(250).optional(),
    notes: z.string().trim().max(500).optional(),
    paymentMethod: z.enum(['pay_on_delivery', 'bank_transfer']),
  })
  .strict();
