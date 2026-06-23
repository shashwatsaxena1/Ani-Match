import { getToken } from './auth.js';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || 'Request failed');
  }
  return payload;
}

export const api = {
  trending: () => request('/anime/trending'),
  popular: () => request('/anime/popular'),
  seasonal: () => request('/anime/seasonal'),
  topManga: () => request('/anime/top-manga'),
  recommendedAnime: () => request('/anime/recommended-anime'),
  recommendedManga: () => request('/anime/recommended-manga'),
  browseMedia: ({ q = '', type = 'ANIME', genres = [], tags = [], maxEpisodes = '', limit = 24 } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (type) params.set('type', type);
    if (genres.length) params.set('genres', genres.join(','));
    if (tags.length) params.set('tags', tags.join(','));
    if (maxEpisodes) params.set('maxEpisodes', String(maxEpisodes));
    if (limit) params.set('limit', String(limit));
    return request(`/anime/browse?${params.toString()}`);
  },
  library: ({ q = '', type = 'ALL', contentKind = 'ALL', genres = [] } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (type && type !== 'ALL') params.set('type', type);
    if (contentKind && contentKind !== 'ALL') params.set('contentKind', contentKind);
    if (genres.length) params.set('genres', genres.join(','));
    return request(`/anime/library?${params.toString()}`);
  },
  search: ({ q = '', genres = [], tags = [], maxEpisodes = '' }) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (genres.length) params.set('genres', genres.join(','));
    if (tags.length) params.set('tags', tags.join(','));
    if (maxEpisodes) params.set('maxEpisodes', String(maxEpisodes));
    return request(`/anime/search?${params.toString()}`);
  },
  detail: id => request(`/anime/${id}`),
  chat: message => request('/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  communityRooms: () => request('/community/rooms'),
  createCommunityRoom: anime => request('/community/rooms', { method: 'POST', body: JSON.stringify({ anime }) }),
  communityMessages: roomId => request(`/community/rooms/${roomId}/messages`),
  sendCommunityMessage: (roomId, message) => request(`/community/rooms/${roomId}/messages`, { method: 'POST', body: JSON.stringify(message) }),
  startSignup: email => request('/auth/signup/start', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyEmail: ({ email, code }) => request('/auth/signup/verify', { method: 'POST', body: JSON.stringify({ email, code }) }),
  completeSignup: payload => request('/auth/signup/complete', { method: 'POST', body: JSON.stringify(payload) }),
  login: payload => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  refreshSession: () => request('/auth/refresh', { method: 'POST', body: JSON.stringify({}) }),
  logout: () => request('/auth/logout', { method: 'POST', body: JSON.stringify({}) }),
  me: () => request('/auth/me'),
  updateProfile: payload => request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  trackActivity: payload => request('/activity', { method: 'POST', body: JSON.stringify(payload) }),
  activityRecommendations: () => request('/activity/recommendations'),
  myActivity: () => request('/activity/me'),
  latestNews: () => request('/news/latest'),
  animeNews: id => request(`/news/anime/${id}`),
  adminStats: () => request('/admin/stats'),
  adminAuditLogs: () => request('/admin/audit-logs?limit=50'),
  adminUsers: () => request('/admin/users?limit=200'),
  adminMedia: type => request(`/admin/media${type ? `?type=${type}` : ''}`),
  uploadMedia: payload => request('/admin/media', { method: 'POST', body: JSON.stringify(payload) }),
  creatorMe: () => request('/creator/me'),
  applyCreator: payload => request('/creator/apply', { method: 'POST', body: JSON.stringify(payload) }),
  updateCreatorChannel: payload => request('/creator/channel', { method: 'PATCH', body: JSON.stringify(payload) }),
  uploadCreatorMedia: payload => request('/creator/media', { method: 'POST', body: JSON.stringify(payload) }),
  creatorMedia: () => request('/creator/media'),
  adminCreatorRequests: status => request(`/admin/creator-requests${status ? `?status=${status}` : ''}`),
  reviewCreatorRequest: (id, payload) => request(`/admin/creator-requests/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminContentReview: () => request('/admin/content-review'),
  reviewCreatorMedia: (id, payload) => request(`/admin/content-review/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
};
