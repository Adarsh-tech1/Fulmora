import { z } from 'zod';

const address = z.object({
  recipientName: z.string().trim().min(2).max(120), phone: z.string().trim().min(7).max(30),
  addressLine1: z.string().trim().min(5).max(255), addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(2).max(100), state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20), country: z.string().trim().min(2).max(80).default('India')
});
export const checkoutSchema = z.object({ body: z.object({ address, paymentMethod: z.enum(['COD', 'MOCK']) }) });
export const sellerOrderStatusSchema = z.object({ body: z.object({ status: z.enum(['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']) }) });
