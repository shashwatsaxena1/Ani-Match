import { getToken } from './auth.js';
import { api } from './api.js';

export function compactAnime(anime = {}) {
  return {
    id: anime.id,
    title: anime.title,
    genres: anime.genres || [],
    season: anime.season || null,
    seasonYear: anime.seasonYear || null,
    coverImage: anime.coverImage || null
  };
}

export async function track(type, payload = {}) {
  if (!getToken()) return null;
  try {
    return await api.trackActivity({ type, ...payload });
  } catch {
    return null;
  }
}
