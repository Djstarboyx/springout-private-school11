import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  BUILTIN_MEDIA_ASSETS,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_MENUS,
  DEFAULT_NEWS_EVENTS,
  DEFAULT_PAGES,
  DEFAULT_SITE_SETTINGS,
} from '../src/lib/springoutSeed.ts';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'springout.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'contributor')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS site_state (
    key TEXT PRIMARY KEY,
    draft_json TEXT NOT NULL,
    published_json TEXT NOT NULL,
    has_unpublished_changes INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    published_at TEXT
  );

  CREATE TABLE IF NOT EXISTS pages (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    seo_description TEXT NOT NULL DEFAULT '',
    is_homepage INTEGER NOT NULL DEFAULT 0,
    visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public', 'hidden', 'draft')),
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'draft')),
    has_unpublished_changes INTEGER NOT NULL DEFAULT 0,
    draft_sections_json TEXT NOT NULL,
    published_sections_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    published_at TEXT,
    updated_by TEXT
  );

  CREATE TABLE IF NOT EXISTS page_revisions (
    id TEXT PRIMARY KEY,
    page_id TEXT NOT NULL,
    revision_type TEXT NOT NULL CHECK(revision_type IN ('draft', 'published', 'restore')),
    note TEXT NOT NULL DEFAULT '',
    sections_json TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_by_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    pinned INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'draft')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS news_events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    body TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'news' CHECK(category IN ('news', 'event')),
    event_date TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'draft')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    url TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK(media_type IN ('image', 'video', 'document')),
    size_bytes INTEGER NOT NULL DEFAULT 0,
    alt_text TEXT NOT NULL DEFAULT '',
    uploaded_by TEXT NOT NULL DEFAULT 'System',
    is_built_in INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_name TEXT NOT NULL,
    actor_username TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

function toSafeUsername(raw: string): string {
  const base = raw
    .split('@')[0]
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .slice(0, 36);
  if (base.length >= 3) return base;
  return `${base || 'staff'}_usr`.slice(0, 36);
}

function migrateLegacySchema(): void {
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const hasUserEmail = userCols.some((c) => c.name === 'email');
  const hasUserUsername = userCols.some((c) => c.name === 'username');

  if (hasUserEmail && !hasUserUsername) {
    const legacyUsers = db.prepare('SELECT * FROM users ORDER BY created_at ASC').all() as Array<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: string;
      active: number;
      created_at: string;
      last_login_at: string | null;
    }>;

    const used = new Set<string>();
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN;');
    try {
      db.exec(`
        CREATE TABLE users_new (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          username TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'contributor')),
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          last_login_at TEXT
        );
      `);

      const insertUser = db.prepare(
        'INSERT INTO users_new (id, name, username, password_hash, role, active, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const u of legacyUsers) {
        const base = toSafeUsername(u.email || u.name || 'staff');
        let candidate = base;
        let suffix = 2;
        while (used.has(candidate)) {
          candidate = `${base.slice(0, 34)}_${suffix++}`;
        }
        used.add(candidate);
        insertUser.run(u.id, u.name, candidate, u.password_hash, u.role, u.active, u.created_at, u.last_login_at);
      }

      db.exec('DROP TABLE users;');
      db.exec('ALTER TABLE users_new RENAME TO users;');
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  const logCols = db.prepare('PRAGMA table_info(audit_logs)').all() as Array<{ name: string }>;
  const hasActorEmail = logCols.some((c) => c.name === 'actor_email');
  const hasActorUsername = logCols.some((c) => c.name === 'actor_username');
  if (hasActorEmail && !hasActorUsername) {
    db.exec('ALTER TABLE audit_logs RENAME COLUMN actor_email TO actor_username;');
  }
}

migrateLegacySchema();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, derivedBuf);
}

export function addAuditLog(actorName: string, actorUsername: string, action: string, target: string): void {
  const id = `log-${crypto.randomUUID()}`;
  db.prepare(
    'INSERT INTO audit_logs (id, actor_name, actor_username, action, target, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, actorName, actorUsername, action, target, new Date().toISOString());
}

export function seedInitialData(): void {
  const now = new Date().toISOString();

  // Seed settings
  const existingSettings = db.prepare('SELECT key FROM site_state WHERE key = ?').get('settings');
  if (!existingSettings) {
    const json = JSON.stringify(DEFAULT_SITE_SETTINGS);
    db.prepare(
      'INSERT INTO site_state (key, draft_json, published_json, has_unpublished_changes, updated_at, published_at) VALUES (?, ?, ?, 0, ?, ?)'
    ).run('settings', json, json, now, now);
  }

  // Seed menus
  const existingMenus = db.prepare('SELECT key FROM site_state WHERE key = ?').get('menus');
  if (!existingMenus) {
    const json = JSON.stringify(DEFAULT_MENUS);
    db.prepare(
      'INSERT INTO site_state (key, draft_json, published_json, has_unpublished_changes, updated_at, published_at) VALUES (?, ?, ?, 0, ?, ?)'
    ).run('menus', json, json, now, now);
  }

  // Seed default homepage
  const pageCount = db.prepare('SELECT COUNT(*) as count FROM pages').get() as { count: number };
  if (pageCount.count === 0) {
    for (const page of DEFAULT_PAGES) {
      const sectionsJson = JSON.stringify(page.draftSections);
      db.prepare(
        `INSERT INTO pages (id, slug, title, seo_description, is_homepage, visibility, status, has_unpublished_changes, draft_sections_json, published_sections_json, updated_at, published_at, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
      ).run(
        page.id,
        page.slug,
        page.title,
        page.seoDescription,
        page.isHomepage ? 1 : 0,
        page.visibility,
        page.status,
        sectionsJson,
        sectionsJson,
        now,
        now,
        'System'
      );

      db.prepare(
        `INSERT INTO page_revisions (id, page_id, revision_type, note, sections_json, created_by, created_by_name, created_at)
         VALUES (?, ?, 'published', ?, ?, 'system', 'Initial Seed', ?)`
      ).run(`rev-init-${page.id}`, page.id, 'Initial Springout website baseline', sectionsJson, now);
    }
  }

  // Seed announcements
  const annCount = db.prepare('SELECT COUNT(*) as count FROM announcements').get() as { count: number };
  if (annCount.count === 0) {
    const insertAnn = db.prepare(
      'INSERT INTO announcements (id, title, body, category, pinned, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const a of DEFAULT_ANNOUNCEMENTS) {
      insertAnn.run(a.id, a.title, a.body, a.category, a.pinned ? 1 : 0, a.status, now, now);
    }
  }

  // Seed news & events
  const newsCount = db.prepare('SELECT COUNT(*) as count FROM news_events').get() as { count: number };
  if (newsCount.count === 0) {
    const insertNews = db.prepare(
      'INSERT INTO news_events (id, title, summary, body, category, event_date, location, image_url, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const n of DEFAULT_NEWS_EVENTS) {
      insertNews.run(
        n.id,
        n.title,
        n.summary,
        n.body,
        n.category,
        n.eventDate,
        n.location,
        n.imageUrl,
        n.status,
        now,
        now
      );
    }
  }

  // Seed built-in media library records
  const insertMedia = db.prepare(
    `INSERT OR IGNORE INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, alt_text, uploaded_by, is_built_in, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  );
  for (const m of BUILTIN_MEDIA_ASSETS) {
    const filePath = path.join(process.cwd(), 'public', m.url.replace(/^\//, ''));
    let actualSize = m.sizeBytes;
    if (fs.existsSync(filePath)) {
      actualSize = fs.statSync(filePath).size;
    }
    insertMedia.run(
      m.id,
      m.filename,
      m.originalName,
      m.url,
      m.mimeType,
      m.mediaType,
      actualSize,
      m.altText,
      m.uploadedBy,
      m.createdAt
    );
  }

  // Optional env-configured admin account (takes precedence over first-run setup)
  const rawEnvAdminUser = (process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envAdminUsername = rawEnvAdminUser ? toSafeUsername(rawEnvAdminUser) : '';
  const envAdminPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envAdminUsername && envAdminPass && envAdminPass.length >= 6) {
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(envAdminUsername) as
      | { id: string }
      | undefined;
    const hashed = hashPassword(envAdminPass);
    if (existing) {
      db.prepare('UPDATE users SET password_hash = ?, role = ?, active = 1 WHERE id = ?').run(
        hashed,
        'admin',
        existing.id
      );
    } else {
      db.prepare(
        'INSERT INTO users (id, name, username, password_hash, role, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
      ).run(`usr-${crypto.randomUUID()}`, 'School Administrator', envAdminUsername, hashed, 'admin', now);
    }
  }
}

seedInitialData();
