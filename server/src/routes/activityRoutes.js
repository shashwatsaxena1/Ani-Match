import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { getActivityRecommendations, getUserActivity, trackActivity } from '../services/activityService.js';

const router = express.Router();

router.post('/', requireAuth, (req, res, next) => {
  try {
    res.status(201).json({ event: trackActivity(req.user.id, req.body || {}) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ activity: getUserActivity(req.user.id, Number(req.query.limit) || 60) });
});

router.get('/recommendations', requireAuth, async (req, res, next) => {
  try {
    res.json(await getActivityRecommendations(req.user));
  } catch (error) {
    next(error);
  }
});

export default router;
