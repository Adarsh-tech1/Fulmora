import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { authRepository } from './auth.repository.js';

const hash = (token) => createHash('sha256').update(token).digest('hex');
function accessToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL });
}
async function issueRefresh(userId) {
  const token = randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400000);
  await authRepository.createRefreshToken(userId, hash(token), expiresAt);
  return token;
}

export const authService = {
  async register(input) {
    if (await authRepository.findUserByEmail(input.email)) throw new AppError('An account with this email already exists.', 409, 'EMAIL_IN_USE');
    const passwordHash = await bcrypt.hash(input.password, 12);
    let id;
    try {
      id = await authRepository.createUser({ ...input, passwordHash });
    } catch (error) {
      if (error.code === 11000) {
        throw new AppError('An account with this email already exists.', 409, 'EMAIL_IN_USE');
      }
      throw error;
    }
    const user = { id, role: 'CUSTOMER' };
    return { accessToken: accessToken(user), refreshToken: await issueRefresh(id), user: await authRepository.getProfile(id) };
  },
  async login({ email, password }) {
    const user = await authRepository.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
    if (user.status !== 'ACTIVE') throw new AppError('This account is not active.', 403, 'ACCOUNT_INACTIVE');
    return { accessToken: accessToken(user), refreshToken: await issueRefresh(user.id), user: await authRepository.getProfile(user.id) };
  },
  async refresh(rawToken) {
    if (!rawToken) throw new AppError('Refresh token is required.', 401, 'INVALID_REFRESH_TOKEN');
    const user = await authRepository.consumeRefreshToken(hash(rawToken));
    if (!user) throw new AppError('Refresh token is invalid or expired.', 401, 'INVALID_REFRESH_TOKEN');
    return { accessToken: accessToken(user), refreshToken: await issueRefresh(user.id) };
  },
  async logout(rawToken) {
    if (rawToken) await authRepository.deleteRefreshToken(hash(rawToken));
  },
  profile(userId) { return authRepository.getProfile(userId); },
  updateProfile(userId, input) { return authRepository.updateProfile(userId, input); }
};
