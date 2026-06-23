import { getAnimeDetail, getSeasonalAnime } from './anilistService.js';

const JIKAN_BASE = 'https://api.jikan.moe/v4';
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();

function titleOf(anime) {
  return anime?.title?.english || anime?.title?.romaji || anime?.title?.native || 'Anime';
}

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry || Date.now() - entry.createdAt > CACHE_MS) return null;
  return entry.value;
}

function cacheSet(key, value) {
  cache.set(key, { createdAt: Date.now(), value });
  return value;
}

async function jikan(path) {
  const cached = cacheGet(path);
  if (cached) return cached;

  const response = await fetch(`${JIKAN_BASE}${path}`, { headers: { Accept: 'application/json' } });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload?.message || `Jikan request failed with status ${response.status}`);
    error.status = response.status || 502;
    throw error;
  }
  return cacheSet(path, payload);
}

function formatArticle(item, anime) {
  return {
    id: `${anime?.id || anime?.idMal || 'anime'}-${item.mal_id || item.url}`,
    animeId: anime?.id || null,
    idMal: anime?.idMal || null,
    animeName: titleOf(anime),
    season: anime?.season && anime?.seasonYear ? `${anime.season} ${anime.seasonYear}` : anime?.seasonYear ? String(anime.seasonYear) : 'Season unknown',
    title: item.title || 'Anime news',
    excerpt: item.excerpt || item.forum_url || '',
    url: item.url,
    imageUrl: item.images?.jpg?.image_url || item.image_url || anime?.coverImage?.large || anime?.coverImage?.medium || '',
    date: item.date || item.published_at || item.created_at || null,
    source: 'Jikan / MyAnimeList news'
  };
}

export async function getNewsForAnime(anilistId, limit = 6) {
  const anime = await getAnimeDetail(anilistId);
  if (!anime?.idMal) return { anime, news: [] };
  const payload = await jikan(`/anime/${anime.idMal}/news`);
  const news = (payload.data || []).slice(0, limit).map(item => formatArticle(item, anime));
  return { anime, news };
}

export async function getLatestAnimeNews(limit = 12) {
  const seasonal = await getSeasonalAnime(10);
  const candidates = seasonal.anime.filter(item => item.idMal).slice(0, 7);
  const result = [];

  for (const anime of candidates) {
    try {
      const payload = await jikan(`/anime/${anime.idMal}/news`);
      const entries = (payload.data || []).slice(0, 2).map(item => formatArticle(item, anime));
      result.push(...entries);
    } catch (error) {
      console.warn(`Could not fetch news for ${titleOf(anime)}: ${error.message}`);
    }
    if (result.length >= limit) break;
  }

  result.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return { season: `${seasonal.season} ${seasonal.seasonYear}`, news: result.slice(0, limit) };
}
