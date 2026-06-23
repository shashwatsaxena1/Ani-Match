import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { createCustomMedia, customMediaStats, listCustomMedia, listPendingCreatorMedia, reviewCustomMedia } from '../services/customMediaService.js';
import { creatorStats, listCreatorRequests, reviewCreatorRequest } from '../services/creatorService.js';
import { trackActivity } from '../services/activityService.js';
import { listAuditLogs, writeAuditLog } from '../services/auditService.js';
import { listUsers, setUserRole } from '../services/authService.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', (_req, res) => {
  res.json({ stats: { ...customMediaStats(), ...creatorStats() } });
});

router.get('/users', (req, res) => {
  res.json({ users: listUsers({ limit: Number(req.query.limit) || 200 }) });
});

router.patch('/users/:id/role', (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only Super Admin can change user roles.' });
    }
    const user = setUserRole(req.params.id, req.body?.role, req.user, req);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

router.get('/audit-logs', (req, res) => {
  res.json({ logs: listAuditLogs({ limit: Number(req.query.limit) || 100, action: req.query.action, actorId: req.query.actorId }) });
});

router.get('/media', (req, res) => {
  res.json({ media: listCustomMedia({ type: req.query.type, limit: Number(req.query.limit) || 120, includeUnapproved: true }) });
});

router.post('/media', (req, res, next) => {
  try {
    const media = createCustomMedia({ ...(req.body || {}), approvalStatus: 'approved', source: 'Admin upload', rightsDeclaration: true }, req.user.id);
    trackActivity(req.user.id, { type: 'admin_upload', anime: media, genres: media.genres });
    writeAuditLog({ actorId: req.user.id, actorEmail: req.user.email, action: 'ADMIN_MEDIA_CREATED', entityType: media.type, entityId: media.id, metadata: { title: media.title?.english, contentKind: media.contentKind }, req });
    res.status(201).json({ media });
  } catch (error) {
    next(error);
  }
});

router.get('/creator-requests', (req, res) => {
  res.json({ requests: listCreatorRequests(req.query.status || 'pending') });
});

router.patch('/creator-requests/:id', (req, res, next) => {
  try {
    const channel = reviewCreatorRequest(req.params.id, {
      decision: req.body?.decision,
      reason: req.body?.reason,
      reviewedBy: req.user.id
    });
    writeAuditLog({ actorId: req.user.id, actorEmail: req.user.email, action: 'CREATOR_REQUEST_REVIEWED', entityType: 'creator_channel', entityId: channel.id, metadata: { decision: req.body?.decision, reason: req.body?.reason }, req });
    res.json({ channel });
  } catch (error) {
    next(error);
  }
});

router.get('/content-review', (_req, res) => {
  res.json({ media: listPendingCreatorMedia(120) });
});

router.patch('/content-review/:id', (req, res, next) => {
  try {
    const media = reviewCustomMedia(req.params.id, {
      decision: req.body?.decision,
      reason: req.body?.reason,
      reviewedBy: req.user.id
    });
    writeAuditLog({ actorId: req.user.id, actorEmail: req.user.email, action: 'CREATOR_MEDIA_REVIEWED', entityType: media.type, entityId: media.id, metadata: { decision: req.body?.decision, reason: req.body?.reason }, req });
    res.json({ media });
  } catch (error) {
    next(error);
  }
});

export default router;
