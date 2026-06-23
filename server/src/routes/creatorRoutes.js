import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { applyForCreator, createCreatorUpload, getMyCreatorHub, updateMyChannel } from '../services/creatorService.js';
import { trackActivity } from '../services/activityService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/me', (req, res) => {
  res.json(getMyCreatorHub(req.user));
});

router.post('/apply', (req, res, next) => {
  try {
    const channel = applyForCreator(req.user, req.body || {});
    trackActivity(req.user.id, { type: 'creator_apply', query: channel.channelName, genres: channel.genres });
    res.status(201).json({ channel });
  } catch (error) {
    next(error);
  }
});

router.patch('/channel', (req, res, next) => {
  try {
    res.json({ channel: updateMyChannel(req.user, req.body || {}) });
  } catch (error) {
    next(error);
  }
});

router.get('/media', (req, res) => {
  res.json(getMyCreatorHub(req.user));
});

router.post('/media', (req, res, next) => {
  try {
    const media = createCreatorUpload(req.user, req.body || {});
    trackActivity(req.user.id, { type: 'creator_upload', anime: media, genres: media.genres });
    res.status(201).json({ media });
  } catch (error) {
    next(error);
  }
});

export default router;
