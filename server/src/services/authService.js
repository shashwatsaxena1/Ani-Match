import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { writeAuditLog } from './auditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

const TOKEN_SECRET = process.env.AUTH_SECRET || 'animatch-dev-secret-change-me';
const ACCESS_TOKEN_TTL_MS = (Number(process.env.ACCESS_TOKEN_MAX_AGE_SECONDS) || 15 * 60) * 1000;
const REFRESH_TOKEN_TTL_MS = (Number(process.env.REFRESH_TOKEN_MAX_AGE_SECONDS) || 30 * 24 * 60 * 60) * 1000;
const CODE_TTL_MS = 15 * 60 * 1000;
const pendingSignups = new Map();
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@animatch.local').toLowerCase();
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345';
const ALLOWED_ROLES = ['user', 'creator', 'moderator', 'admin', 'super_admin'];

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify({ users: [] }, null, 2));
  if (!fs.existsSync(SESSIONS_FILE)) fs.writeFileSync(SESSIONS_FILE, JSON.stringify({ sessions: [] }, null, 2));
}

function readUsersDb() {
  ensureDataFiles();
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    const db = { users: Array.isArray(parsed.users) ? parsed.users : [] };
    return seedDefaultAdmin(db);
  } catch {
    return seedDefaultAdmin({ users: [] });
  }
}

function writeUsersDb(db) {
  ensureDataFiles();
  fs.writeFileSync(USERS_FILE, JSON.stringify(db, null, 2));
}

function readSessionsDb() {
  ensureDataFiles();
  try {
    const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
    return { sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [] };
  } catch {
    return { sessions: [] };
  }
}

function writeSessionsDb(db) {
  ensureDataFiles();
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(db, null, 2));
}

function seedDefaultAdmin(db) {
  const hasAdmin = db.users.some(user => ['admin', 'super_admin'].includes(user.role) || user.email === DEFAULT_ADMIN_EMAIL);
  if (hasAdmin) return db;

  const now = new Date().toISOString();
  db.users.unshift({
    id: 'admin-default',
    email: DEFAULT_ADMIN_EMAIL,
    username: 'AniMatch Super Admin',
    password: hashPassword(DEFAULT_ADMIN_PASSWORD),
    verified: true,
    role: 'super_admin',
    favoriteGenres: ['Action', 'Fantasy', 'Mystery'],
    favoriteAnime: ['Death Note', 'Jujutsu Kaisen'],
    favoriteManga: ['One Piece'],
    failedLoginAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now
  });
  writeUsersDb(db);
  return db;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanText(value, max = 120) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function sign(value) {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(value).digest('base64url');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('base64url');
}

function assertStrongPassword(password) {
  const value = String(password || '');
  const checks = [
    { ok: value.length >= 10, message: 'Password must be at least 10 characters long.' },
    { ok: /[a-z]/.test(value), message: 'Password must include a lowercase letter.' },
    { ok: /[A-Z]/.test(value), message: 'Password must include an uppercase letter.' },
    { ok: /\d/.test(value), message: 'Password must include a number.' },
    { ok: /[^A-Za-z0-9]/.test(value), message: 'Password must include a special character.' }
  ];
  const failed = checks.find(check => !check.ok);
  if (failed) {
    const error = new Error(failed.message);
    error.status = 400;
    throw error;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(24).toString('base64url');
  const hash = crypto.pbkdf2Sync(String(password), salt, 210000, 64, 'sha512').toString('base64url');
  return { salt, hash, algorithm: 'pbkdf2-sha512', iterations: 210000 };
}

function verifyPassword(password, stored) {
  if (!stored?.salt || !stored?.hash) return false;
  const iterations = Number(stored.iterations) || 120000;
  const candidate = crypto.pbkdf2Sync(String(password), stored.salt, iterations, 64, 'sha512').toString('base64url');
  const a = Buffer.from(candidate);
  const b = Buffer.from(stored.hash);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function makeAccessToken(user) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({
    sub: user.id,
    email: user.email,
    role: user.role || 'user',
    type: 'access',
    iat: Date.now(),
    exp: Date.now() + ACCESS_TOKEN_TTL_MS
  }));
  const unsigned = `${header}.${payload}`;
  return `${unsigned}.${sign(unsigned)}`;
}

function decodeAndVerifyAccessToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const expected = sign(unsigned);
  const a = Buffer.from(parts[2]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (payload.type !== 'access') return null;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function makeRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

function createSession(user, req = null) {
  const accessToken = makeAccessToken(user);
  const refreshToken = makeRefreshToken();
  const now = Date.now();
  const db = readSessionsDb();
  db.sessions.unshift({
    id: crypto.randomUUID(),
    userId: user.id,
    refreshTokenHash: hashToken(refreshToken),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + REFRESH_TOKEN_TTL_MS).toISOString(),
    lastUsedAt: new Date(now).toISOString(),
    revokedAt: null,
    ip: req?.ip || req?.socket?.remoteAddress || null,
    userAgent: req?.headers?.['user-agent'] || null
  });
  db.sessions = db.sessions.filter(session => !session.revokedAt && new Date(session.expiresAt).getTime() > now).slice(0, 10000);
  writeSessionsDb(db);
  return { token: accessToken, accessToken, refreshToken };
}

function cleanList(value) {
  if (Array.isArray(value)) return value.map(item => cleanText(item, 120)).filter(Boolean).slice(0, 20);
  return String(value || '')
    .split(',')
    .map(item => cleanText(item, 120))
    .filter(Boolean)
    .slice(0, 20);
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    verified: Boolean(user.verified),
    favoriteGenres: user.favoriteGenres || [],
    favoriteAnime: user.favoriteAnime || [],
    favoriteManga: user.favoriteManga || [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    role: user.role || 'user'
  };
}

export function verifyToken(token) {
  const payload = decodeAndVerifyAccessToken(token);
  if (!payload) return null;
  const db = readUsersDb();
  const user = db.users.find(entry => entry.id === payload.sub);
  if (!user || !user.verified) return null;
  if (user.lockedUntil && Date.now() < new Date(user.lockedUntil).getTime()) return null;
  return publicUser(user);
}

export function refreshSession(refreshToken, req = null) {
  const tokenHash = hashToken(refreshToken || '');
  const sessionsDb = readSessionsDb();
  const index = sessionsDb.sessions.findIndex(session => session.refreshTokenHash === tokenHash);
  if (index === -1) {
    const error = new Error('Invalid refresh session. Please log in again.');
    error.status = 401;
    throw error;
  }

  const session = sessionsDb.sessions[index];
  if (session.revokedAt || Date.now() > new Date(session.expiresAt).getTime()) {
    const error = new Error('Session expired. Please log in again.');
    error.status = 401;
    throw error;
  }

  const user = readUsersDb().users.find(entry => entry.id === session.userId);
  if (!user || !user.verified) {
    const error = new Error('User account is no longer active.');
    error.status = 401;
    throw error;
  }

  const next = createSession(user, req);
  sessionsDb.sessions[index] = { ...session, revokedAt: new Date().toISOString(), revokeReason: 'rotated' };
  writeSessionsDb(sessionsDb);
  return { ...next, user: publicUser(user) };
}

export function revokeSession(refreshToken, user = null, req = null) {
  const tokenHash = hashToken(refreshToken || '');
  const db = readSessionsDb();
  let revoked = false;
  db.sessions = db.sessions.map(session => {
    if (session.refreshTokenHash === tokenHash && !session.revokedAt) {
      revoked = true;
      return { ...session, revokedAt: new Date().toISOString(), revokeReason: 'logout' };
    }
    return session;
  });
  writeSessionsDb(db);
  if (revoked) writeAuditLog({ actorId: user?.id, actorEmail: user?.email, action: 'AUTH_LOGOUT', req });
  return { message: 'Logged out.' };
}

export function startSignup(emailInput, req = null) {
  const email = normalizeEmail(emailInput);
  if (!validateEmail(email)) {
    const error = new Error('Enter a valid email address.');
    error.status = 400;
    throw error;
  }

  const db = readUsersDb();
  if (db.users.some(user => user.email === email)) {
    const error = new Error('An account already exists with this email. Please log in.');
    error.status = 409;
    throw error;
  }

  const code = String(crypto.randomInt(100000, 999999));
  pendingSignups.set(email, {
    email,
    codeHash: hashToken(code),
    verified: false,
    expiresAt: Date.now() + CODE_TTL_MS,
    attempts: 0
  });

  console.log(`AniMatch verification code for ${email}: ${code}`);
  writeAuditLog({ action: 'AUTH_SIGNUP_STARTED', entityType: 'user', entityId: email, req });
  return {
    email,
    message: 'Verification code generated. In production, connect SMTP/SendGrid and email this code.',
    devVerificationCode: process.env.NODE_ENV === 'production' ? undefined : code
  };
}

export function verifySignupEmail(emailInput, codeInput, req = null) {
  const email = normalizeEmail(emailInput);
  const pending = pendingSignups.get(email);
  if (!pending) {
    const error = new Error('No signup request found for this email. Start signup again.');
    error.status = 404;
    throw error;
  }
  if (Date.now() > pending.expiresAt) {
    pendingSignups.delete(email);
    const error = new Error('Verification code expired. Please request a new code.');
    error.status = 410;
    throw error;
  }

  pending.attempts += 1;
  if (pending.attempts > 5) {
    pendingSignups.delete(email);
    writeAuditLog({ action: 'AUTH_SIGNUP_OTP_LOCKED', entityType: 'user', entityId: email, status: 'blocked', req });
    const error = new Error('Too many wrong attempts. Please request a new code.');
    error.status = 429;
    throw error;
  }

  if (hashToken(String(codeInput || '').trim()) !== pending.codeHash) {
    const error = new Error('Incorrect verification code.');
    error.status = 400;
    throw error;
  }

  pending.verified = true;
  pendingSignups.set(email, pending);
  writeAuditLog({ action: 'AUTH_EMAIL_VERIFIED', entityType: 'user', entityId: email, req });
  return { email, message: 'Email verified. You can now finish your profile.' };
}

export function completeSignup({ email: emailInput, password, username, favoriteGenres, favoriteAnime, favoriteManga }, req = null) {
  const email = normalizeEmail(emailInput);
  const pending = pendingSignups.get(email);
  if (!pending?.verified) {
    const error = new Error('Verify your email before completing signup.');
    error.status = 403;
    throw error;
  }
  assertStrongPassword(password);

  const db = readUsersDb();
  if (db.users.some(user => user.email === email)) {
    const error = new Error('An account already exists with this email. Please log in.');
    error.status = 409;
    throw error;
  }

  const now = new Date().toISOString();
  const user = {
    id: crypto.randomUUID(),
    email,
    username: cleanText(username, 40) || email.split('@')[0] || 'Anime Fan',
    password: hashPassword(String(password)),
    verified: true,
    role: 'user',
    favoriteGenres: cleanList(favoriteGenres),
    favoriteAnime: cleanList(favoriteAnime),
    favoriteManga: cleanList(favoriteManga),
    failedLoginAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now
  };

  db.users.push(user);
  writeUsersDb(db);
  pendingSignups.delete(email);
  const session = createSession(user, req);
  writeAuditLog({ actorId: user.id, actorEmail: user.email, action: 'AUTH_SIGNUP_COMPLETED', entityType: 'user', entityId: user.id, req });
  return { ...session, user: publicUser(user) };
}

export function login({ email: emailInput, password }, req = null) {
  const email = normalizeEmail(emailInput);
  const db = readUsersDb();
  const index = db.users.findIndex(entry => entry.email === email);
  const user = index === -1 ? null : db.users[index];

  if (!user) {
    writeAuditLog({ actorEmail: email, action: 'AUTH_LOGIN_FAILED', status: 'failed', metadata: { reason: 'unknown_email' }, req });
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  if (user.lockedUntil && Date.now() < new Date(user.lockedUntil).getTime()) {
    const error = new Error('Account temporarily locked after too many failed logins. Try again later.');
    error.status = 423;
    throw error;
  }

  if (!verifyPassword(String(password || ''), user.password)) {
    const attempts = Number(user.failedLoginAttempts || 0) + 1;
    db.users[index] = {
      ...user,
      failedLoginAttempts: attempts,
      lockedUntil: attempts >= 7 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
      updatedAt: new Date().toISOString()
    };
    writeUsersDb(db);
    writeAuditLog({ actorId: user.id, actorEmail: user.email, action: 'AUTH_LOGIN_FAILED', status: 'failed', metadata: { attempts }, req });
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  if (!user.verified) {
    const error = new Error('Verify your email before logging in.');
    error.status = 403;
    throw error;
  }

  db.users[index] = { ...user, failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  writeUsersDb(db);
  const nextUser = db.users[index];
  const session = createSession(nextUser, req);
  writeAuditLog({ actorId: nextUser.id, actorEmail: nextUser.email, action: 'AUTH_LOGIN_SUCCESS', entityType: 'user', entityId: nextUser.id, req });
  return { ...session, user: publicUser(nextUser) };
}

export function updateProfile(userId, updates = {}, req = null) {
  const db = readUsersDb();
  const index = db.users.findIndex(user => user.id === userId);
  if (index === -1) {
    const error = new Error('User not found.');
    error.status = 404;
    throw error;
  }

  const current = db.users[index];
  db.users[index] = {
    ...current,
    username: updates.username !== undefined ? cleanText(updates.username, 40) || current.username : current.username,
    favoriteGenres: updates.favoriteGenres !== undefined ? cleanList(updates.favoriteGenres) : current.favoriteGenres,
    favoriteAnime: updates.favoriteAnime !== undefined ? cleanList(updates.favoriteAnime) : current.favoriteAnime,
    favoriteManga: updates.favoriteManga !== undefined ? cleanList(updates.favoriteManga) : current.favoriteManga,
    updatedAt: new Date().toISOString()
  };
  writeUsersDb(db);
  writeAuditLog({ actorId: userId, action: 'USER_PROFILE_UPDATED', entityType: 'user', entityId: userId, req });
  return publicUser(db.users[index]);
}

export function setUserRole(userId, role, actor = null, req = null) {
  const nextRole = ALLOWED_ROLES.includes(role) ? role : 'user';
  const db = readUsersDb();
  const index = db.users.findIndex(user => user.id === userId);
  if (index === -1) {
    const error = new Error('User not found.');
    error.status = 404;
    throw error;
  }
  db.users[index] = {
    ...db.users[index],
    role: nextRole,
    updatedAt: new Date().toISOString()
  };
  writeUsersDb(db);
  writeAuditLog({ actorId: actor?.id, actorEmail: actor?.email, action: 'USER_ROLE_UPDATED', entityType: 'user', entityId: userId, metadata: { role: nextRole }, req });
  return publicUser(db.users[index]);
}

export function listUsers({ limit = 100 } = {}) {
  return readUsersDb().users.slice(0, Math.min(Number(limit) || 100, 500)).map(publicUser);
}
