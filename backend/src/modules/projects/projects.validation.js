import { z } from 'zod';
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a MongoDB ObjectId.');

export const createProjectSchema = z.object({ body: z.object({
  name: z.string().trim().min(2).max(160),
  projectType: z.enum(['bedroom', 'kitchen', 'office', 'living-room', 'bathroom', 'diy']),
  lengthM: z.coerce.number().positive().max(100),
  widthM: z.coerce.number().positive().max(100),
  heightM: z.coerce.number().positive().max(20),
  budget: z.coerce.number().positive().max(100000000).optional()
}) });
export const updateItemSchema = z.object({ body: z.object({ quantity: z.coerce.number().positive().max(100000).optional(), listingId: objectId.optional() }).refine((value) => value.quantity !== undefined || value.listingId !== undefined) });
