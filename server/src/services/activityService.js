import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { searchAnime } from './anilistService.js';
import { filterCustomAnime } from './customMediaService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const ACTIVITY_FILE = path.join(DATA_DIR, 'activity.json');
const MAX_EVENTS_PER_USER = 400;

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ACTIVITY_FILE)) fs.writeFileSync(ACTIVITY_FILE, JSON.stringify({ events: [] }, null, 2));
}

function readDb() {
  ensureFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(ACTIVITY_FILE, 'utf8'));
    return { events: Array.isArray(parsed.events) ? parsed.events : [] };
  } catch {
    return { events: [] };
  }
}

function writeDb(db) {
  ensureFile();
  fs.writeFileSync(ACTIVITY_FILE, JSON.stringify(db, null, 2));
}

function clean(value, max = 300) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function compactAnime(anime = {}) {
  return {
    id: anime.id || anime.animeId || null,
    title: typeof anime.title === 'string' ? anime.title : anime.title?.english || anime.title?.romaji || anime.title?.native || clean(anime.name, 120),
    genres: Array.isArray(anime.genres) ? anime.genres.slice(0, 12) : [],
    season: anime.season || null,
    seasonYear: anime.seasonYear || null,
    coverImage: anime.coverImage || null
  };
}

const WEIGHTS = {
  view: 1,
  search: 1,
  chat: 1,
  watchlist_add: 3,
  favorite_add: 4,
  rating: 2,
  community_join: 2,
  admin_upload: 0
};

export function trackActivity(userId, input = {}) {
  if (!userId) {
    const error = new Error('Login required to track activity.');
    error.status = 401;
    throw error;
  }

  const type = clean(input.type, 40) || 'view';
  const event = {
    id: `activity-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    userId,
    type,
    anime: compactAnime(input.anime || {}),
    query: clean(input.query, 180) || null,
    genres: Array.isArray(input.genres) ? input.genres.map(item => clean(item, 80)).filter(Boolean).slice(0, 12) : [],
    rating: Number(input.rating) || null,
    weight: WEIGHTS[type] || 1,
    createdAt: new Date().toISOString()
  };

  const db = readDb();
  const otherEvents = db.events.filter(item => item.userId !== userId);
  const userEvents = db.events.filter(item => item.userId === userId);
  userEvents.unshift(event);
  db.events = [...userEvents.slice(0, MAX_EVENTS_PER_USER), ...otherEvents];
  writeDb(db);
  return event;
}

export function getUserActivity(userId, limit = 80) {
  return readDb().events
    .filter(event => event.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);
}

function addScore(map, key, score) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + score);
}

export function buildGenreProfile(user, events = []) {
  const scores = new Map();
  (user.favoriteGenres || []).forEach(genre => addScore(scores, genre, 5));
  (user.favoriteAnime || []).forEach(() => {});

  for (const event of events) {
    const weight = Number(event.weight || 1);
    (event.genres || []).forEach(genre => addScore(scores, genre, weight));
    (event.anime?.genres || []).forEach(genre => addScore(scores, genre, weight));
    if (event.rating >= 4) (event.anime?.genres || []).forEach(genre => addScore(scores, genre, weight + 2));
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([genre, score]) => ({ genre, score }));
}

export async function getActivityRecommendations(user) {
  const events = getUserActivity(user.id, 100);
  const genreProfile = buildGenreProfile(user, events);
  const topGenres = genreProfile.slice(0, 4).map(item => item.genre);
  const seenIds = new Set(events.map(event => event.anime?.id).filter(Boolean));

  const anime = await searchAnime({
    search: null,
    genreIn: topGenres.length ? topGenres : (user.favoriteGenres?.length ? user.favoriteGenres : null),
    tagIn: null,
    maxEpisodes: null,
    sort: ['SCORE_DESC', 'POPULARITY_DESC'],
    perPage: 20
  });

  const custom = filterCustomAnime({ genreIn: topGenres, limit: 8 });
  const merged = [...custom, ...anime]
    .filter(item => !seenIds.has(item.id))
    .slice(0, 16);

  return {
    topGenres,
    genreProfile: genreProfile.slice(0, 8),
    activityCount: events.length,
    recommendations: merged,
    reason: topGenres.length
      ? `Recommended from your strongest genres: ${topGenres.slice(0, 3).join(', ')}.`
      : 'Recommended from your profile and popular highly-rated anime because we need more activity data.'
  };
}
