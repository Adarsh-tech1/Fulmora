import { asyncHandler, success } from '../../utils/errors.js';
import { env } from '../../config/env.js';
import { authService } from './auth.service.js';

const cookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/api/v1/auth',
  maxAge,
});
const setRefreshCookie = (res, token) => res.cookie('fulmora_refresh', token, cookieOptions(env.REFRESH_TOKEN_DAYS * 86400000));
export const authController = {
  register: asyncHandler(async (req, res) => {
    const result = await authService.register(req.validated.body);
    setRefreshCookie(res, result.refreshToken);
    return success(res, { accessToken: result.accessToken, user: result.user }, 201);
  }),
  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.validated.body);
    setRefreshCookie(res, result.refreshToken);
    return success(res, { accessToken: result.accessToken, user: result.user });
  }),
  refresh: asyncHandler(async (req, res) => {
    const result = await authService.refresh(req.cookies.fulmora_refresh);
    setRefreshCookie(res, result.refreshToken);
    return success(res, { accessToken: result.accessToken });
  }),
  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.cookies.fulmora_refresh);
    res.clearCookie('fulmora_refresh', cookieOptions(0));
    return success(res, { loggedOut: true });
  }),
  profile: asyncHandler(async (req, res) => success(res, { user: await authService.profile(req.user.sub) })),
  updateProfile: asyncHandler(async (req, res) => success(res, { user: await authService.updateProfile(req.user.sub, req.validated.body) }))
};
