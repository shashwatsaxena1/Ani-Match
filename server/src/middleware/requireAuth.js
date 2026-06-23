import { verifyToken } from '../services/authService.js';
import { parseCookies } from '../security/cookies.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  const cookieToken = parseCookies(req).animatch_access || null;
  const user = verifyToken(bearerToken || cookieToken);
  if (!user) return res.status(401).json({ error: 'You must be logged in to access this.' });
  req.user = user;
  next();
}
