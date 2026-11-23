/**
 * @notice Zod Validation Schemas for Quotes
 * @dev Rejects unknown fields (.strict()) and strictly bounds coordinates and numbers.
 */
import { z } from 'zod';

export const GetQuoteSchema = z
  .object({
    pickup: z
      .object({
        address: z.string().trim().min(3).max(250),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .strict(),
    dropoff: z
      .object({
        address: z.string().trim().min(3).max(250),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .strict(),
    weightKg: z.number().positive().max(100),
    size: z.enum(['small', 'medium', 'large']),
  })
  .strict();
