import express from 'express';
import { addMessage, getOrCreateRoom, getRoom, listMessages, listRooms } from '../services/communityService.js';

const router = express.Router();

router.get('/rooms', (_req, res) => {
  res.json({ rooms: listRooms() });
});

router.post('/rooms', (req, res, next) => {
  try {
    const room = getOrCreateRoom(req.body?.anime || req.body);
    res.status(201).json({ room });
  } catch (error) {
    next(error);
  }
});

router.get('/rooms/:roomId/messages', (req, res) => {
  const room = getRoom(req.params.roomId);
  const roomMessages = listMessages(req.params.roomId);
  if (!room || !roomMessages) return res.status(404).json({ error: 'Community room not found' });
  res.json({ room, messages: roomMessages });
});

router.post('/rooms/:roomId/messages', (req, res, next) => {
  try {
    const message = addMessage(req.params.roomId, req.body || {});
    if (!message) return res.status(404).json({ error: 'Community room not found' });
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
});

export default router;
