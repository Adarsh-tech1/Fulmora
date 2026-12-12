import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { requireTrustedOrigin } from '../../middleware/trustedOrigin.js';
import { authController } from './auth.controller.js';
import { loginSchema, profileSchema, registerSchema } from './auth.validation.js';

export const authRoutes = Router();
authRoutes.post('/register', validate(registerSchema), authController.register);
authRoutes.post('/login', validate(loginSchema), authController.login);
authRoutes.post('/refresh', requireTrustedOrigin, authController.refresh);
authRoutes.post('/logout', requireTrustedOrigin, authController.logout);
authRoutes.get('/profile', requireAuth, authController.profile);
authRoutes.put('/profile', requireAuth, validate(profileSchema), authController.updateProfile);
