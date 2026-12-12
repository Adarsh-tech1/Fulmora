import { RefreshToken, User } from '../../models/index.js';

const profile = (user) => user && ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  created_at: user.created_at,
});

export const authRepository = {
  async findUserByEmail(email) {
    const user = await User.findOne({ email }).select('+password_hash').lean();
    return user && { ...profile(user), password_hash: user.password_hash, status: user.status };
  },
  async createUser({ name, email, passwordHash }) {
    const user = await User.create({ name, email, password_hash: passwordHash });
    return String(user._id);
  },
  async createRefreshToken(userId, tokenHash, expiresAt) {
    await RefreshToken.create({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt });
  },
  async consumeRefreshToken(tokenHash) {
    const token = await RefreshToken.findOneAndDelete({ token_hash: tokenHash, expires_at: { $gt: new Date() } }).lean();
    if (!token) return null;
    const user = await User.findOne({ _id: token.user_id, status: 'ACTIVE' }).lean();
    return user && { id: String(user._id), role: user.role, status: user.status };
  },
  async deleteRefreshToken(tokenHash) {
    await RefreshToken.deleteOne({ token_hash: tokenHash });
  },
  async getProfile(userId) {
    return profile(await User.findById(userId).lean());
  },
  async updateProfile(userId, { name, email }) {
    const user = await User.findByIdAndUpdate(userId, { $set: { name, email } }, { new: true, runValidators: true }).lean();
    return profile(user);
  },
};
