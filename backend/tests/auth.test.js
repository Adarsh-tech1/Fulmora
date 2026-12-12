import { beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash } from 'node:crypto';

const repository = vi.hoisted(() => ({
  findUserByEmail: vi.fn(),
  createUser: vi.fn(),
  createRefreshToken: vi.fn(),
  consumeRefreshToken: vi.fn(),
  deleteRefreshToken: vi.fn(),
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock('../src/modules/auth/auth.repository.js', () => ({ authRepository: repository }));

import { authService } from '../src/modules/auth/auth.service.js';
import { registerSchema, loginSchema } from '../src/modules/auth/auth.validation.js';
import { env } from '../src/config/env.js';
import { requireAuth } from '../src/middleware/auth.js';

describe('authentication validation', () => {
  it('accepts valid registration input', () => {
    const result = registerSchema.safeParse({
      body: { name: 'FULMORA Customer', email: ' Customer@Example.com ', password: 'StrongPass123' },
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid email and weak passwords', () => {
    expect(registerSchema.safeParse({ body: { name: 'Customer', email: 'not-an-email', password: 'StrongPass123' } }).success).toBe(false);
    expect(registerSchema.safeParse({ body: { name: 'Customer', email: 'customer@example.com', password: 'short' } }).success).toBe(false);
  });

  it('rejects missing login fields', () => {
    expect(loginSchema.safeParse({ body: { email: 'customer@example.com' } }).success).toBe(false);
    expect(loginSchema.safeParse({ body: { password: 'StrongPass123' } }).success).toBe(false);
  });
});

describe('authentication service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers a customer with a bcrypt hash', async () => {
    repository.findUserByEmail.mockResolvedValue(null);
    repository.createUser.mockResolvedValue(42);
    repository.createRefreshToken.mockResolvedValue();
    repository.getProfile.mockResolvedValue({ id: 42, name: 'FULMORA Customer', email: 'customer@example.com', role: 'CUSTOMER' });

    const result = await authService.register({
      name: 'FULMORA Customer',
      email: 'customer@example.com',
      password: 'StrongPass123',
    });

    expect(repository.createUser).toHaveBeenCalledWith(expect.objectContaining({
      name: 'FULMORA Customer',
      email: 'customer@example.com',
      passwordHash: expect.any(String),
    }));
    expect(result.user).toEqual(expect.objectContaining({ role: 'CUSTOMER' }));
    expect(result.accessToken).toBeTruthy();
  });

  it('rejects duplicate email with conflict status', async () => {
    repository.findUserByEmail.mockResolvedValue({ id: 7 });
    await expect(authService.register({
      name: 'FULMORA Customer',
      email: 'existing@example.com',
      password: 'StrongPass123',
    })).rejects.toMatchObject({ status: 409, code: 'EMAIL_IN_USE' });
  });

  it('rejects incorrect and missing login credentials', async () => {
    const passwordHash = await bcrypt.hash('StrongPass123', 4);
    repository.findUserByEmail.mockResolvedValue({
      id: 9,
      name: 'Customer',
      email: 'customer@example.com',
      password_hash: passwordHash,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    await expect(authService.login({ email: 'customer@example.com', password: 'WrongPass123' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('rejects a non-existent account', async () => {
    repository.findUserByEmail.mockResolvedValue(null);
    await expect(authService.login({ email: 'missing@example.com', password: 'StrongPass123' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('rejects suspended accounts', async () => {
    const passwordHash = await bcrypt.hash('StrongPass123', 4);
    repository.findUserByEmail.mockResolvedValue({
      id: 10,
      password_hash: passwordHash,
      role: 'CUSTOMER',
      status: 'SUSPENDED',
    });
    await expect(authService.login({ email: 'customer@example.com', password: 'StrongPass123' }))
      .rejects.toMatchObject({ status: 403, code: 'ACCOUNT_INACTIVE' });
  });

  it('accepts a valid password and produces a signed access token', async () => {
    const passwordHash = await bcrypt.hash('StrongPass123', 4);
    repository.findUserByEmail.mockResolvedValue({
      id: 11,
      password_hash: passwordHash,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    repository.createRefreshToken.mockResolvedValue();
    repository.getProfile.mockResolvedValue({ id: 11, name: 'Customer', email: 'customer@example.com', role: 'CUSTOMER' });

    const result = await authService.login({ email: 'customer@example.com', password: 'StrongPass123' });
    const payload = jwt.verify(result.accessToken, env.JWT_ACCESS_SECRET);
    expect(payload.sub).toBe('11');
    expect(payload.role).toBe('CUSTOMER');
  });

  it('rejects an expired access token', () => {
    const token = jwt.sign({ sub: '11', role: 'CUSTOMER' }, env.JWT_ACCESS_SECRET, { expiresIn: -1 });
    expect(() => jwt.verify(token, env.JWT_ACCESS_SECRET)).toThrow();
  });

  it('rejects protected access without an authorization token', async () => {
    let receivedError;
    await requireAuth({ get: () => undefined }, {}, (error) => { receivedError = error; });
    expect(receivedError).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
  });

  it('rejects an expired token through the authentication middleware', async () => {
    const token = jwt.sign({ sub: '11', role: 'CUSTOMER' }, env.JWT_ACCESS_SECRET, { expiresIn: -1 });
    let receivedError;
    await requireAuth({ get: () => `Bearer ${token}` }, {}, (error) => { receivedError = error; });
    expect(receivedError).toMatchObject({ status: 401, code: 'INVALID_TOKEN' });
  });

  it('rejects a missing or invalid refresh token', async () => {
    await expect(authService.refresh(null)).rejects.toMatchObject({ status: 401, code: 'INVALID_REFRESH_TOKEN' });
    repository.consumeRefreshToken.mockResolvedValue(null);
    await expect(authService.refresh('invalid-token')).rejects.toMatchObject({ status: 401, code: 'INVALID_REFRESH_TOKEN' });
  });

  it('rotates a valid refresh token', async () => {
    repository.consumeRefreshToken.mockResolvedValue({ id: 11, role: 'CUSTOMER', status: 'ACTIVE' });
    repository.createRefreshToken.mockResolvedValue();

    const result = await authService.refresh('valid-refresh-token');
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(repository.consumeRefreshToken).toHaveBeenCalledWith(
      createHash('sha256').update('valid-refresh-token').digest('hex'),
    );
    expect(repository.createRefreshToken).toHaveBeenCalled();
  });
});
