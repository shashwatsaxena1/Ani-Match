const KEYS = {
  watchlist: 'animatch.watchlist',
  favorites: 'animatch.favorites',
  history: 'animatch.history',
  ratings: 'animatch.ratings',
  communityProfile: 'animatch.communityProfile'
};

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getList(type) {
  return read(KEYS[type], []);
}

export function toggleItem(type, item) {
  const list = getList(type);
  const exists = list.some(entry => entry.id === item.id);
  const next = exists ? list.filter(entry => entry.id !== item.id) : [compactAnime(item), ...list];
  write(KEYS[type], next);
  window.dispatchEvent(new Event('animatch-storage'));
  return next;
}

export function saveHistory(item) {
  const list = getList('history').filter(entry => entry.id !== item.id);
  write(KEYS.history, [compactAnime(item), ...list].slice(0, 20));
  window.dispatchEvent(new Event('animatch-storage'));
}

export function rateAnime(id, rating) {
  const ratings = read(KEYS.ratings, {});
  ratings[id] = rating;
  write(KEYS.ratings, ratings);
  window.dispatchEvent(new Event('animatch-storage'));
}

export function getRatings() {
  return read(KEYS.ratings, {});
}

export function isSaved(type, id) {
  return getList(type).some(entry => entry.id === id);
}

export function clearList(type) {
  write(KEYS[type], []);
  window.dispatchEvent(new Event('animatch-storage'));
}

export function compactAnime(anime) {
  return {
    id: anime.id,
    title: anime.title,
    coverImage: anime.coverImage,
    bannerImage: anime.bannerImage,
    averageScore: anime.averageScore || anime.score,
    episodes: anime.episodes,
    genres: anime.genres,
    status: anime.status,
    description: anime.description
  };
}


export function getCommunityProfile() {
  const profile = read(KEYS.communityProfile, null);
  if (profile?.nickname) return profile;
  const fallback = { nickname: `AnimeFan${Math.floor(Math.random() * 9000) + 1000}` };
  write(KEYS.communityProfile, fallback);
  return fallback;
}

export function saveCommunityProfile(profile) {
  const next = {
    nickname: String(profile?.nickname || 'AnimeFan').trim().slice(0, 32) || 'AnimeFan'
  };
  write(KEYS.communityProfile, next);
  window.dispatchEvent(new Event('animatch-storage'));
  return next;
}
