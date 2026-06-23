import express from 'express';
import { getChatRecommendations } from '../services/chatbotService.js';
import { verifyToken } from '../services/authService.js';

const router = express.Router();

function getOptionalUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  return verifyToken(token);
}

router.post('/', async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    if (!message) return res.status(400).json({ error: 'Message is required' });
    const user = getOptionalUser(req);
    const result = await getChatRecommendations(message, user);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
