import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const AUDIT_FILE = path.join(DATA_DIR, 'auditLogs.json');
const MAX_AUDIT_ROWS = Number(process.env.MAX_AUDIT_ROWS) || 5000;

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(AUDIT_FILE)) fs.writeFileSync(AUDIT_FILE, JSON.stringify({ logs: [] }, null, 2));
}

function readDb() {
  ensureFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(AUDIT_FILE, 'utf8'));
    return { logs: Array.isArray(parsed.logs) ? parsed.logs : [] };
  } catch {
    return { logs: [] };
  }
}

function writeDb(db) {
  ensureFile();
  fs.writeFileSync(AUDIT_FILE, JSON.stringify(db, null, 2));
}

export function writeAuditLog({ actorId = null, actorEmail = null, action, entityType = null, entityId = null, status = 'success', metadata = {}, req = null } = {}) {
  if (!action) return null;
  const db = readDb();
  const log = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actorId,
    actorEmail,
    action,
    entityType,
    entityId,
    status,
    ip: req?.ip || req?.socket?.remoteAddress || null,
    userAgent: req?.headers?.['user-agent'] || null,
    metadata,
    createdAt: new Date().toISOString()
  };
  db.logs.unshift(log);
  db.logs = db.logs.slice(0, MAX_AUDIT_ROWS);
  writeDb(db);
  return log;
}

export function listAuditLogs({ limit = 100, action = '', actorId = '' } = {}) {
  const wantedAction = String(action || '').trim().toLowerCase();
  const wantedActor = String(actorId || '').trim();
  return readDb().logs
    .filter(log => !wantedAction || String(log.action).toLowerCase().includes(wantedAction))
    .filter(log => !wantedActor || log.actorId === wantedActor)
    .slice(0, Math.min(Number(limit) || 100, 500));
}
