import { z } from 'zod';
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a MongoDB ObjectId.');

export const sellerRegistrationSchema = z.object({ body: z.object({
  businessName: z.string().trim().min(2).max(180),
  businessType: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(30),
  address: z.string().trim().min(8).max(500),
  gstin: z.string().trim().max(20).optional().or(z.literal(''))
}) });

export const listingSchema = z.object({ body: z.object({
  productId: objectId,
  sku: z.string().trim().min(2).max(80),
  price: z.coerce.number().positive().max(10000000),
  stockQuantity: z.coerce.number().int().min(0).max(1000000)
}) });

export const stockSchema = z.object({ body: z.object({ stockQuantity: z.coerce.number().int().min(0).max(1000000) }) });
export const updateListingSchema = z.object({ body: z.object({
  price: z.coerce.number().positive().max(10000000),
  stockQuantity: z.coerce.number().int().min(0).max(1000000),
  status: z.enum(['ACTIVE', 'INACTIVE'])
}) });
export const orderStatusSchema = z.object({ body: z.object({ status: z.enum(['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']) }) });
