import express from 'express';
import {
  getTrendingAnime,
  getPopularAnime,
  getSeasonalAnime,
  getTopManga,
  getRecommendedAnime,
  getRecommendedManga,
  searchAnime,
  searchManga,
  getAnimeDetail
} from '../services/anilistService.js';
import { searchCustomMedia } from '../services/customMediaService.js';

const router = express.Router();

router.get('/trending', async (req, res, next) => {
  try {
    const anime = await getTrendingAnime(Number(req.query.limit) || 14);
    res.json({ anime });
  } catch (error) {
    next(error);
  }
});

router.get('/popular', async (req, res, next) => {
  try {
    const anime = await getPopularAnime(Number(req.query.limit) || 14);
    res.json({ anime });
  } catch (error) {
    next(error);
  }
});

router.get('/seasonal', async (_req, res, next) => {
  try {
    const data = await getSeasonalAnime(14);
    res.json(data);
  } catch (error) {
    next(error);
  }
});


router.get('/top-manga', async (req, res, next) => {
  try {
    const manga = await getTopManga(Number(req.query.limit) || 14);
    res.json({ manga });
  } catch (error) {
    next(error);
  }
});

router.get('/recommended-anime', async (req, res, next) => {
  try {
    const anime = await getRecommendedAnime(Number(req.query.limit) || 14);
    res.json({ anime });
  } catch (error) {
    next(error);
  }
});

router.get('/recommended-manga', async (req, res, next) => {
  try {
    const manga = await getRecommendedManga(Number(req.query.limit) || 14);
    res.json({ manga });
  } catch (error) {
    next(error);
  }
});

router.get('/browse', async (req, res, next) => {
  try {
    const genreIn = req.query.genres ? String(req.query.genres).split(',').filter(Boolean) : null;
    const tagIn = req.query.tags ? String(req.query.tags).split(',').filter(Boolean) : null;
    const type = String(req.query.type || 'ANIME').toUpperCase() === 'MANGA' ? 'MANGA' : 'ANIME';
    const perPage = Number(req.query.limit) || 24;
    const sort = req.query.q ? ['SEARCH_MATCH', 'POPULARITY_DESC'] : ['POPULARITY_DESC', 'SCORE_DESC'];

    if (type === 'MANGA') {
      const manga = await searchManga({ search: req.query.q || null, genreIn, tagIn, sort, perPage });
      return res.json({ media: manga });
    }

    const anime = await searchAnime({
      search: req.query.q || null,
      genreIn,
      tagIn,
      maxEpisodes: req.query.maxEpisodes ? Number(req.query.maxEpisodes) : null,
      sort,
      perPage
    });
    res.json({ media: anime });
  } catch (error) {
    next(error);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const genreIn = req.query.genres ? String(req.query.genres).split(',').filter(Boolean) : null;
    const tagIn = req.query.tags ? String(req.query.tags).split(',').filter(Boolean) : null;
    const maxEpisodes = req.query.maxEpisodes ? Number(req.query.maxEpisodes) : null;
    const anime = await searchAnime({
      search: req.query.q || null,
      genreIn,
      tagIn,
      maxEpisodes,
      sort: req.query.q ? ['SEARCH_MATCH', 'POPULARITY_DESC'] : ['POPULARITY_DESC', 'SCORE_DESC'],
      perPage: Number(req.query.limit) || 20
    });
    res.json({ anime });
  } catch (error) {
    next(error);
  }
});


router.get('/library', async (req, res, next) => {
  try {
    const genreIn = req.query.genres ? String(req.query.genres).split(',').filter(Boolean) : null;
    const type = req.query.type && req.query.type !== 'ALL' ? String(req.query.type).toUpperCase() : null;
    const contentKind = req.query.contentKind && req.query.contentKind !== 'ALL' ? String(req.query.contentKind).toUpperCase() : null;
    const media = searchCustomMedia({
      search: req.query.q || null,
      type,
      genreIn,
      contentKind,
      limit: Number(req.query.limit) || 80
    });
    res.json({ media });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const anime = await getAnimeDetail(req.params.id);
    if (!anime) return res.status(404).json({ error: 'Anime not found' });
    res.json({ anime });
  } catch (error) {
    next(error);
  }
});

export default router;
