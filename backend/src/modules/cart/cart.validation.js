import { z } from 'zod';
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a MongoDB ObjectId.');
export const addCartItemSchema = z.object({ body: z.object({ listingId: objectId, quantity: z.coerce.number().int().positive().max(1000) }) });
export const updateCartItemSchema = z.object({ body: z.object({ quantity: z.coerce.number().int().positive().max(1000) }) });
