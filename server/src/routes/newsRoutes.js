import express from 'express';
import { getLatestAnimeNews, getNewsForAnime } from '../services/newsService.js';

const router = express.Router();

router.get('/latest', async (req, res, next) => {
  try {
    res.json(await getLatestAnimeNews(Number(req.query.limit) || 12));
  } catch (error) {
    next(error);
  }
});

router.get('/anime/:id', async (req, res, next) => {
  try {
    res.json(await getNewsForAnime(req.params.id, Number(req.query.limit) || 6));
  } catch (error) {
    next(error);
  }
});

export default router;
