import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const MEDIA_FILE = path.join(DATA_DIR, 'customMedia.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(MEDIA_FILE)) fs.writeFileSync(MEDIA_FILE, JSON.stringify({ media: [] }, null, 2));
}

function readDb() {
  ensureFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(MEDIA_FILE, 'utf8'));
    return { media: Array.isArray(parsed.media) ? parsed.media : [] };
  } catch {
    return { media: [] };
  }
}

function writeDb(db) {
  ensureFile();
  fs.writeFileSync(MEDIA_FILE, JSON.stringify(db, null, 2));
}

function clean(value, max = 500) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanMultiline(value, max = 8000) {
  return String(value || '').replace(/\r/g, '').trim().slice(0, max);
}

function cleanList(value, maxItems = 12) {
  if (Array.isArray(value)) return value.map(item => clean(item, 120)).filter(Boolean).slice(0, maxItems);
  return String(value || '').split(',').map(item => clean(item, 120)).filter(Boolean).slice(0, maxItems);
}

function cleanLines(value, maxItems = 80) {
  if (Array.isArray(value)) return value.map(item => clean(item, 1000)).filter(Boolean).slice(0, maxItems);
  return String(value || '')
    .split(/\n|,/)
    .map(item => clean(item, 1000))
    .filter(Boolean)
    .slice(0, maxItems);
}

function makeTitle(title) {
  const text = clean(title, 140) || 'Untitled';
  return { romaji: text, english: text, native: text };
}

function normalizeApprovalStatus(input = {}) {
  const status = clean(input.approvalStatus || input.visibility || input.statusForReview, 40).toLowerCase();
  if (['approved', 'pending', 'rejected', 'taken_down', 'draft'].includes(status)) return status;
  return input.source === 'Creator upload' ? 'pending' : 'approved';
}

function normalizePublishStatus(input = {}, approvalStatus = 'approved') {
  const status = clean(input.publishStatus || input.streamingStatus || input.publicationStatus, 40).toLowerCase();
  if (['published', 'draft', 'hidden', 'scheduled'].includes(status)) return status;
  return approvalStatus === 'approved' ? 'published' : 'draft';
}

function normalizeEpisodeList(input = {}) {
  const rows = Array.isArray(input.episodeList) ? input.episodeList : [];
  const normalized = rows
    .map((episode, index) => ({
      number: Number(episode.number || index + 1),
      title: clean(episode.title, 160) || `Episode ${Number(episode.number || index + 1)}`,
      videoUrl: clean(episode.videoUrl, 1200),
      thumbnailUrl: clean(episode.thumbnailUrl, 1200),
      releaseDate: clean(episode.releaseDate, 60),
      subtitles: cleanList(episode.subtitles, 12),
      dubs: cleanList(episode.dubs, 12)
    }))
    .filter(episode => episode.videoUrl);

  const videoUrl = clean(input.videoUrl, 1200);
  if (!normalized.length && videoUrl) {
    normalized.push({
      number: Number(input.episodeNumber) || 1,
      title: clean(input.episodeTitle, 160) || `Episode ${Number(input.episodeNumber) || 1}`,
      videoUrl,
      thumbnailUrl: clean(input.thumbnailUrl || input.coverImage, 1200),
      releaseDate: clean(input.releaseDate, 60),
      subtitles: cleanList(input.subtitleLanguages || input.subtitles, 12),
      dubs: cleanList(input.dubLanguages || input.dubs, 12)
    });
  }

  return normalized;
}

function normalizeChapterList(input = {}) {
  const rows = Array.isArray(input.chapterList) ? input.chapterList : [];
  const normalized = rows
    .map((chapter, index) => ({
      number: Number(chapter.number || index + 1),
      title: clean(chapter.title, 160) || `Chapter ${Number(chapter.number || index + 1)}`,
      pdfUrl: clean(chapter.pdfUrl || chapter.mangaUrl, 1200),
      pageUrls: cleanLines(chapter.pageUrls || chapter.chapterPages || chapter.images, 120),
      releaseDate: clean(chapter.releaseDate, 60)
    }))
    .filter(chapter => chapter.pdfUrl || chapter.pageUrls.length);

  const mangaUrl = clean(input.mangaUrl || input.chapterUrl || input.pdfUrl, 1200);
  const pageUrls = cleanLines(input.chapterPages || input.pageUrls || input.mangaPages, 160);
  if (!normalized.length && (mangaUrl || pageUrls.length)) {
    normalized.push({
      number: Number(input.chapterNumber) || 1,
      title: clean(input.chapterTitle, 160) || `Chapter ${Number(input.chapterNumber) || 1}`,
      pdfUrl: mangaUrl,
      pageUrls,
      releaseDate: clean(input.releaseDate, 60)
    });
  }

  return normalized;
}

function normalizeCustomMedia(input = {}, createdBy = null) {
  const type = String(input.type || 'ANIME').toUpperCase() === 'MANGA' ? 'MANGA' : 'ANIME';
  const titleText = clean(input.title, 140);
  if (!titleText) {
    const error = new Error('Title is required.');
    error.status = 400;
    throw error;
  }

  const season = clean(input.season, 20).toUpperCase();
  const validSeason = ['WINTER', 'SPRING', 'SUMMER', 'FALL'].includes(season) ? season : null;
  const seasonYear = Number(input.seasonYear || input.year || new Date().getFullYear());
  const now = new Date().toISOString();
  const cover = clean(input.coverImage || input.posterUrl || '', 1200);
  const banner = clean(input.bannerImage || input.bannerUrl || cover, 1200);
  const source = clean(input.source, 80) || 'Admin upload';
  const approvalStatus = normalizeApprovalStatus({ ...input, source });
  const publishStatus = normalizePublishStatus(input, approvalStatus);
  const creatorChannelId = clean(input.creatorChannelId, 120) || null;
  const creatorChannelName = clean(input.creatorChannelName, 120) || null;
  const rightsDeclaration = Boolean(input.rightsDeclaration);
  const isCreatorUpload = source === 'Creator upload';
  const contentKind = isCreatorUpload ? 'CREATOR_ORIGINAL' : 'OFFICIAL_LICENSED';

  if (isCreatorUpload && !rightsDeclaration) {
    const error = new Error('Creator uploads require an original-work rights declaration.');
    error.status = 400;
    throw error;
  }

  const episodesList = type === 'ANIME' ? normalizeEpisodeList(input) : [];
  const chaptersList = type === 'MANGA' ? normalizeChapterList(input) : [];
  const primaryEpisode = episodesList[0] || null;
  const primaryChapter = chaptersList[0] || null;

  return {
    id: `custom-${type.toLowerCase()}-${crypto.randomUUID()}`,
    custom: true,
    source,
    contentKind,
    contentBadge: contentKind === 'OFFICIAL_LICENSED' ? 'Official Licensed' : 'Creator Original',
    type,
    mediaType: type,
    format: type === 'MANGA' ? 'MANGA' : clean(input.format, 30).toUpperCase() || 'TV',
    title: makeTitle(titleText),
    description: cleanMultiline(input.description, 5000),
    coverImage: {
      extraLarge: cover,
      large: cover,
      medium: cover,
      color: contentKind === 'OFFICIAL_LICENSED' ? '#ff405f' : '#8a5cff'
    },
    bannerImage: banner,
    episodes: type === 'ANIME' ? Number(input.episodes) || (episodesList.length || null) : null,
    chapters: type === 'MANGA' ? Number(input.chapters) || (chaptersList.length || null) : null,
    volumes: type === 'MANGA' ? Number(input.volumes) || null : null,
    episodeNumber: type === 'ANIME' ? Number(input.episodeNumber) || primaryEpisode?.number || null : null,
    episodeTitle: type === 'ANIME' ? clean(input.episodeTitle, 160) || primaryEpisode?.title || null : null,
    chapterNumber: type === 'MANGA' ? Number(input.chapterNumber) || primaryChapter?.number || null : null,
    chapterTitle: type === 'MANGA' ? clean(input.chapterTitle, 160) || primaryChapter?.title || null : null,
    status: clean(input.status, 40).toUpperCase() || (approvalStatus === 'approved' ? 'UPLOADED' : 'UNDER_REVIEW'),
    approvalStatus,
    publishStatus,
    public: approvalStatus === 'approved' && publishStatus === 'published',
    rejectionReason: clean(input.rejectionReason, 500) || null,
    reviewedBy: input.reviewedBy || null,
    reviewedAt: input.reviewedAt || null,
    season: type === 'ANIME' ? validSeason : null,
    seasonYear: Number.isFinite(seasonYear) ? seasonYear : new Date().getFullYear(),
    releaseDate: clean(input.releaseDate, 60) || null,
    studios: { nodes: cleanList(input.studios, 8).map((name, index) => ({ id: `custom-studio-${index}`, name })) },
    authors: cleanList(input.authors || input.studios, 8),
    genres: cleanList(input.genres, 12),
    tags: cleanList(input.tags, 15).map((name, index) => ({ id: `custom-tag-${index}`, name, rank: 70, isMediaSpoiler: false })),
    averageScore: Number(input.averageScore) || null,
    meanScore: Number(input.averageScore) || null,
    popularity: Number(input.popularity) || 0,
    externalLinks: clean(input.officialUrl, 1200) ? [{ id: 'custom-official', site: 'Official link', url: clean(input.officialUrl, 1200), type: 'INFO', isDisabled: false }] : [],
    officialUrl: clean(input.officialUrl, 1200) || null,
    videoUrl: type === 'ANIME' ? clean(input.videoUrl, 1200) || primaryEpisode?.videoUrl || null : null,
    mangaUrl: type === 'MANGA' ? clean(input.mangaUrl || input.chapterUrl || input.pdfUrl, 1200) || primaryChapter?.pdfUrl || null : null,
    trailerUrl: clean(input.trailerUrl, 1200) || null,
    thumbnailUrl: clean(input.thumbnailUrl || cover, 1200) || null,
    episodeList: episodesList,
    chapterList: chaptersList,
    readerMode: clean(input.readerMode, 40).toLowerCase() === 'page' ? 'page' : 'vertical',
    subtitleLanguages: cleanList(input.subtitleLanguages || input.subtitles, 12),
    dubLanguages: cleanList(input.dubLanguages || input.dubs, 12),
    contentRating: clean(input.contentRating, 60) || (isCreatorUpload ? 'Original creator submission' : 'Licensed streaming content'),
    rightsDeclaration,
    rightsNote: clean(input.rightsNote, 800) || null,
    rightsOwner: clean(input.rightsOwner || input.licenseOwner, 180) || null,
    licenseStartDate: clean(input.licenseStartDate, 60) || null,
    licenseEndDate: clean(input.licenseEndDate, 60) || null,
    licenseTerritory: clean(input.licenseTerritory || input.territory, 180) || null,
    licenseType: clean(input.licenseType, 120) || (contentKind === 'OFFICIAL_LICENSED' ? 'Streaming / reading rights' : 'Creator-owned original work'),
    licenseNote: cleanMultiline(input.licenseNote, 1200) || null,
    creatorChannelId,
    creatorChannelName,
    characters: { edges: [] },
    relations: { edges: [] },
    recommendations: { nodes: [] },
    createdBy,
    createdAt: now,
    updatedAt: now
  };
}

function effectiveContentKind(item) {
  return item.contentKind || (item.source === 'Creator upload' ? 'CREATOR_ORIGINAL' : 'OFFICIAL_LICENSED');
}

function isPublic(item) {
  return item.public !== false && (item.approvalStatus || 'approved') === 'approved' && (item.publishStatus || 'published') === 'published';
}

export function createCustomMedia(input, createdBy) {
  const db = readDb();
  const item = normalizeCustomMedia(input, createdBy);
  db.media.unshift(item);
  writeDb(db);
  return item;
}

export function listCustomMedia({ type, limit = 100, includeUnapproved = false, ownerId = null, creatorChannelId = null, contentKind = null } = {}) {
  const db = readDb();
  const wantedType = type ? String(type).toUpperCase() : null;
  const wantedKind = contentKind ? String(contentKind).toUpperCase() : null;
  return db.media
    .filter(item => !wantedType || item.type === wantedType || item.mediaType === wantedType)
    .filter(item => !wantedKind || effectiveContentKind(item) === wantedKind)
    .filter(item => includeUnapproved || isPublic(item))
    .filter(item => !ownerId || item.createdBy === ownerId)
    .filter(item => !creatorChannelId || item.creatorChannelId === creatorChannelId)
    .slice(0, limit);
}

export function getCustomMediaById(id, { includeUnapproved = false, ownerId = null } = {}) {
  const item = readDb().media.find(entry => entry.id === id) || null;
  if (!item) return null;
  if (includeUnapproved || isPublic(item) || (ownerId && item.createdBy === ownerId)) return item;
  return null;
}

export function filterCustomAnime({ search, genreIn, maxEpisodes, season, seasonYear, limit = 20, includeUnapproved = false } = {}) {
  const q = clean(search, 120).toLowerCase();
  const genres = Array.isArray(genreIn) ? genreIn.map(g => String(g).toLowerCase()) : [];
  return listCustomMedia({ type: 'ANIME', limit: 500, includeUnapproved })
    .filter(item => {
      const title = item.title?.english || item.title?.romaji || '';
      const text = `${title} ${item.description || ''} ${(item.genres || []).join(' ')}`.toLowerCase();
      const searchOk = !q || text.includes(q);
      const genreOk = !genres.length || (item.genres || []).some(genre => genres.includes(String(genre).toLowerCase()));
      const epOk = !maxEpisodes || !item.episodes || item.episodes < Number(maxEpisodes);
      const seasonOk = !season || item.season === season;
      const yearOk = !seasonYear || Number(item.seasonYear) === Number(seasonYear);
      return searchOk && genreOk && epOk && seasonOk && yearOk;
    })
    .slice(0, limit);
}

export function searchCustomMedia({ search, type, genreIn, contentKind, limit = 80, includeUnapproved = false } = {}) {
  const q = clean(search, 120).toLowerCase();
  const genres = Array.isArray(genreIn) ? genreIn.map(g => String(g).toLowerCase()) : [];
  return listCustomMedia({ type, limit: 1000, includeUnapproved, contentKind })
    .filter(item => {
      const title = item.title?.english || item.title?.romaji || '';
      const text = `${title} ${item.description || ''} ${(item.genres || []).join(' ')} ${item.contentBadge || ''}`.toLowerCase();
      const searchOk = !q || text.includes(q);
      const genreOk = !genres.length || (item.genres || []).some(genre => genres.includes(String(genre).toLowerCase()));
      return searchOk && genreOk;
    })
    .slice(0, limit);
}

export function listPendingCreatorMedia(limit = 100) {
  return listCustomMedia({ limit: 1000, includeUnapproved: true })
    .filter(item => item.source === 'Creator upload' && item.approvalStatus === 'pending')
    .slice(0, limit);
}

export function reviewCustomMedia(mediaId, { decision, reviewedBy, reason = '' } = {}) {
  const db = readDb();
  const index = db.media.findIndex(item => item.id === mediaId);
  if (index === -1) {
    const error = new Error('Creator upload not found.');
    error.status = 404;
    throw error;
  }

  const normalized = clean(decision, 40).toLowerCase();
  const approvalStatus = normalized === 'approve' || normalized === 'approved'
    ? 'approved'
    : normalized === 'take_down' || normalized === 'taken_down'
      ? 'taken_down'
      : 'rejected';

  db.media[index] = {
    ...db.media[index],
    approvalStatus,
    publishStatus: approvalStatus === 'approved' ? 'published' : db.media[index].publishStatus || 'draft',
    public: approvalStatus === 'approved',
    status: approvalStatus === 'approved' ? 'APPROVED' : approvalStatus === 'taken_down' ? 'TAKEN_DOWN' : 'REJECTED',
    rejectionReason: approvalStatus === 'approved' ? null : clean(reason, 500) || 'Rejected by admin review.',
    reviewedBy,
    reviewedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  writeDb(db);
  return db.media[index];
}

export function customMediaStats() {
  const media = listCustomMedia({ limit: 10000, includeUnapproved: true });
  return {
    total: media.length,
    anime: media.filter(item => item.type === 'ANIME').length,
    manga: media.filter(item => item.type === 'MANGA').length,
    officialLicensed: media.filter(item => effectiveContentKind(item) === 'OFFICIAL_LICENSED').length,
    creatorOriginal: media.filter(item => effectiveContentKind(item) === 'CREATOR_ORIGINAL').length,
    streamReady: media.filter(item => item.type === 'ANIME' && (item.videoUrl || item.episodeList?.length)).length,
    readerReady: media.filter(item => item.type === 'MANGA' && (item.mangaUrl || item.chapterList?.length)).length,
    approved: media.filter(item => (item.approvalStatus || 'approved') === 'approved').length,
    pendingCreatorUploads: media.filter(item => item.source === 'Creator upload' && item.approvalStatus === 'pending').length
  };
}
