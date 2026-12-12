import { z } from 'zod';

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const password = z.string()
  .min(10, 'Password must be at least 10 characters.')
  .max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.');
export const registerSchema = z.object({ body: z.object({ name: z.string().trim().min(2).max(120), email, password }) });
export const loginSchema = z.object({ body: z.object({ email, password: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.') }) });
export const profileSchema = z.object({ body: z.object({ name: z.string().trim().min(2).max(120), email }) });
