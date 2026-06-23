import express from 'express';
import { completeSignup, login, refreshSession, revokeSession, startSignup, updateProfile, verifySignupEmail } from '../services/authService.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { clearAuthCookies, parseCookies, setAuthCookies } from '../security/cookies.js';

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40, keyPrefix: 'auth', message: 'Too many authentication requests. Please wait and try again.' });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 12, keyPrefix: 'login', message: 'Too many login attempts from this device. Please wait and try again.' });

router.post('/signup/start', authLimiter, (req, res, next) => {
  try {
    res.status(201).json(startSignup(req.body?.email, req));
  } catch (error) {
    next(error);
  }
});

router.post('/signup/verify', authLimiter, (req, res, next) => {
  try {
    res.json(verifySignupEmail(req.body?.email, req.body?.code, req));
  } catch (error) {
    next(error);
  }
});

router.post('/signup/complete', authLimiter, (req, res, next) => {
  try {
    const result = completeSignup(req.body || {}, req);
    setAuthCookies(res, result);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/login', loginLimiter, (req, res, next) => {
  try {
    const result = login(req.body || {}, req);
    setAuthCookies(res, result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', authLimiter, (req, res, next) => {
  try {
    const cookies = parseCookies(req);
    const result = refreshSession(req.body?.refreshToken || cookies.animatch_refresh, req);
    setAuthCookies(res, result);
    res.json(result);
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
});

router.post('/logout', (req, res, next) => {
  try {
    const cookies = parseCookies(req);
    const result = revokeSession(req.body?.refreshToken || cookies.animatch_refresh, req.user || null, req);
    clearAuthCookies(res);
    res.json(result);
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/profile', requireAuth, (req, res, next) => {
  try {
    res.json({ user: updateProfile(req.user.id, req.body || {}, req) });
  } catch (error) {
    next(error);
  }
});

export default router;
