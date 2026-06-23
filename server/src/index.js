import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import animeRoutes from './routes/animeRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import authRoutes from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import creatorRoutes from './routes/creatorRoutes.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { rateLimit } from './middleware/rateLimit.js';
import { writeAuditLog } from './services/auditService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const ALLOWED_ORIGINS = new Set(String(process.env.ALLOWED_ORIGINS || CLIENT_ORIGIN).split(',').map(origin => origin.trim()).filter(Boolean));

app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(cors({
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.has(origin)) return callback(null, true);
    return callback(new Error('Blocked by CORS policy. Origin is not allowed.'));
  },
  credentials: true
}));
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '350kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 180, keyPrefix: 'api' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'AniMatch API',
    status: 'running',
    mode: process.env.NODE_ENV || 'development',
    security: {
      cookies: 'httpOnly auth cookies enabled',
      roles: ['user', 'creator', 'moderator', 'admin', 'super_admin'],
      auditLogs: true,
      rateLimits: true
    },
    endpoints: ['/api/auth/signup/start', '/api/auth/signup/verify', '/api/auth/signup/complete', '/api/auth/login', '/api/auth/refresh', '/api/auth/logout', '/api/auth/me', '/api/anime/trending', '/api/anime/popular', '/api/anime/seasonal', '/api/anime/search', '/api/anime/:id', '/api/chat', '/api/community/rooms', '/api/activity/recommendations', '/api/admin/media', '/api/admin/audit-logs', '/api/news/latest', '/api/creator/me', '/api/creator/apply', '/api/creator/media']
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/anime', animeRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/creator', creatorRoutes);

app.use((err, req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  writeAuditLog({ action: 'API_ERROR', status: 'failed', entityType: 'request', metadata: { path: req.path, method: req.method, error: err.message, status }, req });
  res.status(status).json({
    error: err.message || 'Something went wrong',
    hint: status >= 500 ? 'Check server logs, internet connection, and external API availability.' : undefined
  });
});

app.listen(PORT, () => {
  console.log(`AniMatch API running on http://localhost:${PORT}`);
});
