import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { setUserRole } from './authService.js';
import { createCustomMedia, listCustomMedia } from './customMediaService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const CREATORS_FILE = path.join(DATA_DIR, 'creators.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CREATORS_FILE)) fs.writeFileSync(CREATORS_FILE, JSON.stringify({ channels: [] }, null, 2));
}

function readDb() {
  ensureFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(CREATORS_FILE, 'utf8'));
    return { channels: Array.isArray(parsed.channels) ? parsed.channels : [] };
  } catch {
    return { channels: [] };
  }
}

function writeDb(db) {
  ensureFile();
  fs.writeFileSync(CREATORS_FILE, JSON.stringify(db, null, 2));
}

function clean(value, max = 500) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanList(value, maxItems = 10) {
  if (Array.isArray(value)) return value.map(item => clean(item, 80)).filter(Boolean).slice(0, maxItems);
  return String(value || '').split(',').map(item => clean(item, 80)).filter(Boolean).slice(0, maxItems);
}

function publicChannel(channel) {
  if (!channel) return null;
  return {
    id: channel.id,
    userId: channel.userId,
    ownerName: channel.ownerName,
    ownerEmail: channel.ownerEmail,
    channelName: channel.channelName,
    handle: channel.handle,
    bio: channel.bio,
    avatarUrl: channel.avatarUrl,
    bannerUrl: channel.bannerUrl,
    links: channel.links || [],
    genres: channel.genres || [],
    status: channel.status,
    reviewNote: channel.reviewNote || null,
    rightsDeclaration: Boolean(channel.rightsDeclaration),
    createdAt: channel.createdAt,
    updatedAt: channel.updatedAt,
    reviewedAt: channel.reviewedAt || null,
    reviewedBy: channel.reviewedBy || null
  };
}

function makeHandle(name) {
  const base = clean(name, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'creator';
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getChannelByUserId(userId) {
  return readDb().channels.find(channel => channel.userId === userId) || null;
}

export function getMyCreatorHub(user) {
  const channel = getChannelByUserId(user.id);
  const media = channel
    ? listCustomMedia({ includeUnapproved: true, ownerId: user.id, limit: 200 })
    : [];
  return { channel: publicChannel(channel), media };
}

export function applyForCreator(user, input = {}) {
  const db = readDb();
  const existing = db.channels.find(channel => channel.userId === user.id);
  if (existing && existing.status !== 'rejected') {
    const error = new Error('You already have a creator application or channel.');
    error.status = 409;
    throw error;
  }

  if (!input.rightsDeclaration) {
    const error = new Error('You must confirm that only original or legally-owned work will be uploaded.');
    error.status = 400;
    throw error;
  }

  const channelName = clean(input.channelName, 80);
  if (!channelName) {
    const error = new Error('Channel name is required.');
    error.status = 400;
    throw error;
  }

  const now = new Date().toISOString();
  const channel = {
    id: `creator-${crypto.randomUUID()}`,
    userId: user.id,
    ownerName: user.username || user.email,
    ownerEmail: user.email,
    channelName,
    handle: makeHandle(channelName),
    bio: clean(input.bio, 1000),
    avatarUrl: clean(input.avatarUrl, 1000),
    bannerUrl: clean(input.bannerUrl, 1000),
    links: cleanList(input.links, 8),
    genres: cleanList(input.genres, 8),
    rightsDeclaration: true,
    status: 'pending',
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now
  };

  if (existing?.status === 'rejected') {
    const index = db.channels.findIndex(item => item.id === existing.id);
    db.channels[index] = channel;
  } else {
    db.channels.unshift(channel);
  }

  writeDb(db);
  return publicChannel(channel);
}

export function updateMyChannel(user, input = {}) {
  const db = readDb();
  const index = db.channels.findIndex(channel => channel.userId === user.id);
  if (index === -1) {
    const error = new Error('Apply for Creator Studio first.');
    error.status = 404;
    throw error;
  }

  db.channels[index] = {
    ...db.channels[index],
    channelName: input.channelName !== undefined ? clean(input.channelName, 80) || db.channels[index].channelName : db.channels[index].channelName,
    bio: input.bio !== undefined ? clean(input.bio, 1000) : db.channels[index].bio,
    avatarUrl: input.avatarUrl !== undefined ? clean(input.avatarUrl, 1000) : db.channels[index].avatarUrl,
    bannerUrl: input.bannerUrl !== undefined ? clean(input.bannerUrl, 1000) : db.channels[index].bannerUrl,
    links: input.links !== undefined ? cleanList(input.links, 8) : db.channels[index].links,
    genres: input.genres !== undefined ? cleanList(input.genres, 8) : db.channels[index].genres,
    updatedAt: new Date().toISOString()
  };

  writeDb(db);
  return publicChannel(db.channels[index]);
}

export function requireApprovedCreatorChannel(user) {
  const channel = getChannelByUserId(user.id);
  if (!channel || channel.status !== 'approved') {
    const error = new Error('Approved Creator Studio access is required.');
    error.status = 403;
    throw error;
  }
  return channel;
}

export function createCreatorUpload(user, input = {}) {
  const channel = requireApprovedCreatorChannel(user);
  if (!input.rightsDeclaration) {
    const error = new Error('Confirm this is your original work or that you own full upload rights.');
    error.status = 400;
    throw error;
  }

  const media = createCustomMedia({
    ...input,
    source: 'Creator upload',
    approvalStatus: 'pending',
    creatorChannelId: channel.id,
    creatorChannelName: channel.channelName,
    rightsDeclaration: true,
    rightsNote: input.rightsNote || 'Creator confirmed original or legally-owned work.'
  }, user.id);

  return media;
}

export function listCreatorRequests(status = 'pending') {
  const wanted = clean(status, 40).toLowerCase();
  return readDb().channels
    .filter(channel => !wanted || wanted === 'all' || channel.status === wanted)
    .map(publicChannel);
}

export function reviewCreatorRequest(channelId, { decision, reviewedBy, reason = '' } = {}) {
  const db = readDb();
  const index = db.channels.findIndex(channel => channel.id === channelId);
  if (index === -1) {
    const error = new Error('Creator request not found.');
    error.status = 404;
    throw error;
  }

  const approved = ['approve', 'approved'].includes(clean(decision, 40).toLowerCase());
  const status = approved ? 'approved' : 'rejected';
  const now = new Date().toISOString();
  db.channels[index] = {
    ...db.channels[index],
    status,
    reviewNote: approved ? null : clean(reason, 500) || 'Rejected by admin review.',
    reviewedBy,
    reviewedAt: now,
    updatedAt: now
  };
  writeDb(db);

  setUserRole(db.channels[index].userId, approved ? 'creator' : 'user');
  return publicChannel(db.channels[index]);
}

export function creatorStats() {
  const channels = readDb().channels;
  return {
    totalCreatorApplications: channels.length,
    pendingCreators: channels.filter(channel => channel.status === 'pending').length,
    approvedCreators: channels.filter(channel => channel.status === 'approved').length,
    rejectedCreators: channels.filter(channel => channel.status === 'rejected').length
  };
}
