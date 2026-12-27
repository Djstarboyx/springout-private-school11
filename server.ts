import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  addAuditLog,
  db,
  hashPassword,
  UPLOADS_DIR,
  verifyPassword,
} from './server/db.ts';
import {
  checkRateLimit,
  clearSessionCookie,
  createSession,
  extractToken,
  requireAuth,
  requireRole,
  resolveSessionUser,
  setSessionCookie,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { safeResolveUploadPath, saveUploadedBuffer } from './server/media.ts';
import { createSectionTemplate } from './src/lib/springoutSeed.ts';
import type {
  AnnouncementItem,
  CmsPage,
  CmsSection,
  MediaAsset,
  MenusState,
  NewsEventItem,
  PageRevision,
  PageVisibility,
  SectionType,
  SiteSettings,
  UserRecord,
  UserRole,
} from './src/types/cms.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

// Security headers suitable for iframe preview + direct hosting
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Serve persistent uploaded media securely
app.get('/uploads/:filename', (req, res) => {
  const resolved = safeResolveUploadPath(req.params.filename);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  res.sendFile(resolved);
});

// Raw binary upload parser ONLY for binary upload routes
const rawUploadParser = express.raw({
  type: (req) => {
    const ct = req.headers['content-type'] || '';
    return !ct.includes('application/json');
  },
  limit: '30mb',
});

app.use(express.json({ limit: '15mb' }));

// Helper utilities
function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const USERNAME_PATTERN = /^[a-z0-9._-]{3,40}$/;

function normalizeUsername(raw: unknown): string {
  return String(raw || '').trim().toLowerCase();
}

function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

function isEnvAdminConfigured(): boolean {
  const user = (process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL || '').trim();
  const pass = (process.env.ADMIN_PASSWORD || '').trim();
  return Boolean(user && pass);
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('vbscript:') || trimmed.startsWith('data:text/html')) {
    return false;
  }
  return true;
}

function sanitizeSections(sections: unknown): CmsSection[] {
  if (!Array.isArray(sections)) {
    throw new Error('Sections must be an array');
  }
  return sections.map((sec) => {
    const s = sec as CmsSection;
    const buttons = Array.isArray(s.buttons)
      ? s.buttons.map((b) => ({
          ...b,
          href: isSafeUrl(b.href) ? b.href : '#',
        }))
      : [];
    const images: Record<string, any> = {};
    if (s.images && typeof s.images === 'object') {
      for (const [k, img] of Object.entries(s.images)) {
        if (img && typeof img === 'object') {
          images[k] = {
            ...img,
            src: isSafeUrl(img.src) ? img.src : '',
          };
        }
      }
    }
    return {
      ...s,
      buttons,
      images,
    };
  });
}

function mapPageRow(row: any): CmsPage {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    seoDescription: row.seo_description || '',
    isHomepage: Boolean(row.is_homepage),
    visibility: row.visibility as PageVisibility,
    status: row.status as 'published' | 'draft',
    hasUnpublishedChanges: Boolean(row.has_unpublished_changes),
    updatedAt: row.updated_at,
    publishedAt: row.published_at || null,
    draftSections: JSON.parse(row.draft_sections_json),
    publishedSections: JSON.parse(row.published_sections_json),
  };
}

function mapAnnouncementRow(row: any): AnnouncementItem {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    pinned: Boolean(row.pinned),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNewsRow(row: any): NewsEventItem {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    body: row.body,
    category: row.category,
    eventDate: row.event_date,
    location: row.location,
    imageUrl: row.image_url,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMediaRow(row: any): MediaAsset {
  return {
    id: row.id,
    filename: row.filename,
    originalName: row.original_name,
    url: row.url,
    mimeType: row.mime_type,
    mediaType: row.media_type,
    sizeBytes: row.size_bytes,
    altText: row.alt_text,
    uploadedBy: row.uploaded_by,
    isBuiltIn: Boolean(row.is_built_in),
    createdAt: row.created_at,
  };
}

function getSiteState(key: 'settings' | 'menus'): {
  draft: any;
  published: any;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
  publishedAt: string | null;
} {
  const row = db.prepare('SELECT * FROM site_state WHERE key = ?').get(key) as any;
  return {
    draft: JSON.parse(row.draft_json),
    published: JSON.parse(row.published_json),
    hasUnpublishedChanges: Boolean(row.has_unpublished_changes),
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

// =============================================================================
// PUBLIC WEBSITE API (Strictly Published Content Only)
// =============================================================================

app.get('/api/public/site', (_req, res) => {
  const settings = getSiteState('settings').published as SiteSettings;
  const menus = getSiteState('menus').published as MenusState;

  const pageRows = db
    .prepare(
      `SELECT id, slug, title, seo_description, is_homepage, visibility, published_sections_json
       FROM pages
       WHERE status = 'published' AND visibility IN ('public', 'hidden')
       ORDER BY is_homepage DESC, title ASC`
    )
    .all() as any[];

  const pages = pageRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    seoDescription: p.seo_description || '',
    isHomepage: Boolean(p.is_homepage),
    visibility: p.visibility as PageVisibility,
    sections: JSON.parse(p.published_sections_json) as CmsSection[],
  }));

  const announcements = (
    db
      .prepare("SELECT * FROM announcements WHERE status = 'published' ORDER BY pinned DESC, created_at DESC")
      .all() as any[]
  ).map(mapAnnouncementRow);

  const newsEvents = (
    db
      .prepare("SELECT * FROM news_events WHERE status = 'published' ORDER BY event_date DESC, created_at DESC")
      .all() as any[]
  ).map(mapNewsRow);

  res.json({
    settings,
    menus,
    pages,
    announcements,
    newsEvents,
    isPreview: false,
  });
});

// =============================================================================
// AUTHENTICATION & FIRST-RUN SETUP
// =============================================================================

app.get('/api/auth/status', (_req, res) => {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  const envConfigured = isEnvAdminConfigured();
  res.json({
    needsSetup: countRow.count === 0 && !envConfigured,
    envAdminConfigured: envConfigured,
  });
});

app.post('/api/auth/setup', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`setup:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
    return;
  }

  if (isEnvAdminConfigured()) {
    res.status(403).json({ error: 'Admin account is configured via environment secrets.' });
    return;
  }

  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (countRow.count > 0) {
    res.status(403).json({ error: 'Initial administrator setup is already completed.' });
    return;
  }

  const name = String(req.body?.name || '').trim();
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || '');

  if (name.length < 2 || !isValidUsername(username) || password.length < 8) {
    res.status(400).json({
      error:
        'Provide a valid name, username (3-40 chars: letters, numbers, dots, underscores, or hyphens), and password (at least 8 characters).',
    });
    return;
  }

  const now = new Date().toISOString();
  const userId = `usr-${crypto.randomUUID()}`;
  const passwordHash = hashPassword(password);

  db.prepare(
    'INSERT INTO users (id, name, username, password_hash, role, active, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
  ).run(userId, name, username, passwordHash, 'admin', now, now);

  addAuditLog(name, username, 'Claimed initial Administrator account', 'System Setup');

  const { token } = createSession(userId);
  setSessionCookie(req, res, token);

  res.status(201).json({
    token,
    user: {
      id: userId,
      name,
      username,
      role: 'admin',
      active: true,
      createdAt: now,
      lastLoginAt: now,
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    return;
  }

  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || '');

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  if (!row.active) {
    res.status(403).json({ error: 'This staff account has been deactivated.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, row.id);
  addAuditLog(row.name, row.username, 'Signed in to Editor Portal', 'Session');

  const { token } = createSession(row.id);
  setSessionCookie(req, res, token);

  res.json({
    token,
    user: {
      id: row.id,
      name: row.name,
      username: row.username,
      role: row.role,
      active: Boolean(row.active),
      createdAt: row.created_at,
      lastLoginAt: now,
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const { token } = extractToken(req);
  if (token) {
    const resolved = resolveSessionUser(token);
    if (resolved) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(resolved.sessionId);
      addAuditLog(resolved.user.name, resolved.user.username, 'Signed out', 'Session');
    }
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// =============================================================================
// PROTECTED CMS API
// =============================================================================

app.get('/api/cms/overview', requireAuth, (_req, res) => {
  const pages = db.prepare('SELECT id, status, has_unpublished_changes FROM pages').all() as any[];
  const mediaCount = (db.prepare('SELECT COUNT(*) as c FROM media_assets').get() as { c: number }).c;
  const annCount = (db.prepare('SELECT COUNT(*) as c FROM announcements').get() as { c: number }).c;
  const newsCount = (db.prepare('SELECT COUNT(*) as c FROM news_events').get() as { c: number }).c;
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users WHERE active = 1').get() as { c: number }).c;
  const settingsState = getSiteState('settings');
  const menusState = getSiteState('menus');
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 12').all() as any[];

  res.json({
    stats: {
      totalPages: pages.length,
      publishedPages: pages.filter((p) => p.status === 'published').length,
      unpublishedPages: pages.filter((p) => Boolean(p.has_unpublished_changes)).length,
      settingsPending: settingsState.hasUnpublishedChanges,
      menusPending: menusState.hasUnpublishedChanges,
      mediaCount,
      announcementsCount: annCount,
      newsEventsCount: newsCount,
      activeUsersCount: userCount,
    },
    recentLogs: logs.map((l) => ({
      id: l.id,
      actorName: l.actor_name,
      actorUsername: l.actor_username,
      action: l.action,
      target: l.target,
      createdAt: l.created_at,
    })),
  });
});

// Preview entire draft site (Settings + Menus + Draft Pages + Announcements + News)
app.get('/api/cms/preview/site', requireAuth, (_req, res) => {
  const settingsState = getSiteState('settings');
  const menusState = getSiteState('menus');
  const pageRows = db.prepare('SELECT * FROM pages ORDER BY is_homepage DESC, title ASC').all() as any[];

  const pages = pageRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    seoDescription: p.seo_description || '',
    isHomepage: Boolean(p.is_homepage),
    visibility: p.visibility as PageVisibility,
    sections: JSON.parse(p.draft_sections_json) as CmsSection[],
  }));

  const announcements = (
    db.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC').all() as any[]
  ).map(mapAnnouncementRow);

  const newsEvents = (
    db.prepare('SELECT * FROM news_events ORDER BY event_date DESC, created_at DESC').all() as any[]
  ).map(mapNewsRow);

  const hasUnpublishedChanges =
    settingsState.hasUnpublishedChanges ||
    menusState.hasUnpublishedChanges ||
    pageRows.some((p) => Boolean(p.has_unpublished_changes));

  res.json({
    settings: settingsState.draft,
    menus: menusState.draft,
    pages,
    announcements,
    newsEvents,
    isPreview: true,
    hasUnpublishedChanges,
  });
});

// =============================================================================
// PAGES & VISUAL EDITOR & REVISIONS
// =============================================================================

app.get('/api/cms/pages', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM pages ORDER BY is_homepage DESC, updated_at DESC').all() as any[];
  res.json({ pages: rows.map(mapPageRow) });
});

app.post('/api/cms/pages', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  const rawSlug = String(req.body?.slug || title);
  const slug = sanitizeSlug(rawSlug);
  const seoDescription = String(req.body?.seoDescription || '').trim();
  const visibility: PageVisibility = ['public', 'hidden', 'draft'].includes(req.body?.visibility)
    ? req.body.visibility
    : 'public';

  if (!title || !slug) {
    res.status(400).json({ error: 'Page title and valid URL slug are required.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM pages WHERE slug = ?').get(slug);
  if (existing) {
    res.status(409).json({ error: `A page with slug "/${slug}" already exists.` });
    return;
  }

  const now = new Date().toISOString();
  const id = `page-${crypto.randomUUID().slice(0, 8)}`;
  const initialSections: CmsSection[] = [
    createSectionTemplate('rich_text'),
    createSectionTemplate('cta_banner'),
  ];
  initialSections[0].content.headingStart = title;
  initialSections[0].content.headingAccent = '';

  const sectionsJson = JSON.stringify(initialSections);
  db.prepare(
    `INSERT INTO pages (id, slug, title, seo_description, is_homepage, visibility, status, has_unpublished_changes, draft_sections_json, published_sections_json, updated_at, published_at, updated_by)
     VALUES (?, ?, ?, ?, 0, ?, 'draft', 1, ?, '[]', ?, NULL, ?)`
  ).run(id, slug, title, seoDescription, visibility, sectionsJson, now, req.user!.name);

  db.prepare(
    `INSERT INTO page_revisions (id, page_id, revision_type, note, sections_json, created_by, created_by_name, created_at)
     VALUES (?, ?, 'draft', ?, ?, ?, ?, ?)`
  ).run(`rev-${crypto.randomUUID()}`, id, 'Created new page', sectionsJson, req.user!.id, req.user!.name, now);

  addAuditLog(req.user!.name, req.user!.username, 'Created page', `${title} (/${slug})`);

  const created = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  res.status(201).json({ page: mapPageRow(created) });
});

app.post(
  '/api/cms/pages/:id/duplicate',
  requireAuth,
  requireRole(['admin', 'editor']),
  (req: AuthenticatedRequest, res) => {
    const src = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id) as any;
    if (!src) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }

    const now = new Date().toISOString();
    const newId = `page-${crypto.randomUUID().slice(0, 8)}`;
    let candidateSlug = `${src.slug}-copy`;
    let suffix = 2;
    while (db.prepare('SELECT id FROM pages WHERE slug = ?').get(candidateSlug)) {
      candidateSlug = `${src.slug}-copy-${suffix++}`;
    }

    const newTitle = `${src.title} (Copy)`;
    db.prepare(
      `INSERT INTO pages (id, slug, title, seo_description, is_homepage, visibility, status, has_unpublished_changes, draft_sections_json, published_sections_json, updated_at, published_at, updated_by)
       VALUES (?, ?, ?, ?, 0, 'draft', 'draft', 1, ?, '[]', ?, NULL, ?)`
    ).run(newId, candidateSlug, newTitle, src.seo_description, src.draft_sections_json, now, req.user!.name);

    addAuditLog(req.user!.name, req.user!.username, 'Duplicated page', `${src.title} -> ${newTitle}`);

    const created = db.prepare('SELECT * FROM pages WHERE id = ?').get(newId);
    res.status(201).json({ page: mapPageRow(created) });
  }
);

app.patch('/api/cms/pages/:id', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Page not found.' });
    return;
  }

  const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
  const slug = req.body?.slug !== undefined ? sanitizeSlug(String(req.body.slug)) : existing.slug;
  const seoDescription =
    req.body?.seoDescription !== undefined ? String(req.body.seoDescription).trim() : existing.seo_description;
  const visibility: PageVisibility =
    req.body?.visibility && ['public', 'hidden', 'draft'].includes(req.body.visibility)
      ? req.body.visibility
      : existing.visibility;
  const isHomepage = req.body?.isHomepage !== undefined ? Boolean(req.body.isHomepage) : Boolean(existing.is_homepage);

  if (!title || !slug) {
    res.status(400).json({ error: 'Title and valid slug are required.' });
    return;
  }

  const conflict = db.prepare('SELECT id FROM pages WHERE slug = ? AND id != ?').get(slug, existing.id);
  if (conflict) {
    res.status(409).json({ error: `Slug "/${slug}" is already used by another page.` });
    return;
  }

  const now = new Date().toISOString();
  if (isHomepage) {
    db.prepare('UPDATE pages SET is_homepage = 0').run();
  }

  db.prepare(
    `UPDATE pages
     SET title = ?, slug = ?, seo_description = ?, visibility = ?, is_homepage = ?, updated_at = ?, updated_by = ?
     WHERE id = ?`
  ).run(title, slug, seoDescription, visibility, isHomepage ? 1 : 0, now, req.user!.name, existing.id);

  addAuditLog(req.user!.name, req.user!.username, 'Updated page settings', `${title} (/${slug})`);

  const updated = db.prepare('SELECT * FROM pages WHERE id = ?').get(existing.id);
  res.json({ page: mapPageRow(updated) });
});

app.put('/api/cms/pages/:id/draft', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Page not found.' });
    return;
  }

  let sections: CmsSection[];
  try {
    sections = sanitizeSections(req.body?.sections);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Invalid sections payload' });
    return;
  }

  const now = new Date().toISOString();
  const sectionsJson = JSON.stringify(sections);
  const hasUnpublished = sectionsJson !== existing.published_sections_json || existing.status === 'draft' ? 1 : 0;

  db.prepare(
    `UPDATE pages
     SET draft_sections_json = ?, has_unpublished_changes = ?, updated_at = ?, updated_by = ?
     WHERE id = ?`
  ).run(sectionsJson, hasUnpublished, now, req.user!.name, existing.id);

  if (req.body?.createRevision) {
    const note = String(req.body?.note || 'Saved draft snapshot').trim().slice(0, 120);
    db.prepare(
      `INSERT INTO page_revisions (id, page_id, revision_type, note, sections_json, created_by, created_by_name, created_at)
       VALUES (?, ?, 'draft', ?, ?, ?, ?, ?)`
    ).run(`rev-${crypto.randomUUID()}`, existing.id, note, sectionsJson, req.user!.id, req.user!.name, now);
    addAuditLog(req.user!.name, req.user!.username, 'Saved page draft', existing.title);
  }

  const updated = db.prepare('SELECT * FROM pages WHERE id = ?').get(existing.id);
  res.json({ page: mapPageRow(updated) });
});

app.delete('/api/cms/pages/:id', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Page not found.' });
    return;
  }
  if (existing.is_homepage) {
    res.status(400).json({ error: 'Cannot delete the active homepage. Set another page as homepage first.' });
    return;
  }

  db.prepare('DELETE FROM pages WHERE id = ?').run(existing.id);
  addAuditLog(req.user!.name, req.user!.username, 'Deleted page', `${existing.title} (/${existing.slug})`);
  res.json({ ok: true });
});

app.get('/api/cms/pages/:id/revisions', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM page_revisions WHERE page_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.params.id) as any[];
  const revisions: PageRevision[] = rows.map((r) => ({
    id: r.id,
    pageId: r.page_id,
    revisionType: r.revision_type,
    note: r.note,
    createdBy: r.created_by,
    createdByName: r.created_by_name,
    createdAt: r.created_at,
    sections: JSON.parse(r.sections_json),
  }));
  res.json({ revisions });
});

app.post(
  '/api/cms/pages/:id/revert',
  requireAuth,
  requireRole(['admin', 'editor']),
  (req: AuthenticatedRequest, res) => {
    const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id) as any;
    if (!page) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }

    const revisionId = String(req.body?.revisionId || '');
    const rev = db
      .prepare('SELECT * FROM page_revisions WHERE id = ? AND page_id = ?')
      .get(revisionId, page.id) as any;
    if (!rev) {
      res.status(404).json({ error: 'Revision not found.' });
      return;
    }

    const now = new Date().toISOString();
    const publishImmediately = Boolean(req.body?.publishImmediately);

    if (publishImmediately) {
      db.prepare(
        `UPDATE pages
         SET draft_sections_json = ?, published_sections_json = ?, has_unpublished_changes = 0, status = 'published', updated_at = ?, published_at = ?, updated_by = ?
         WHERE id = ?`
      ).run(rev.sections_json, rev.sections_json, now, now, req.user!.name, page.id);
    } else {
      const hasUnpublished = rev.sections_json !== page.published_sections_json ? 1 : 0;
      db.prepare(
        `UPDATE pages
         SET draft_sections_json = ?, has_unpublished_changes = ?, updated_at = ?, updated_by = ?
         WHERE id = ?`
      ).run(rev.sections_json, hasUnpublished, now, req.user!.name, page.id);
    }

    db.prepare(
      `INSERT INTO page_revisions (id, page_id, revision_type, note, sections_json, created_by, created_by_name, created_at)
       VALUES (?, ?, 'restore', ?, ?, ?, ?, ?)`
    ).run(
      `rev-${crypto.randomUUID()}`,
      page.id,
      `Reverted to version from ${new Date(rev.created_at).toLocaleString()}`,
      rev.sections_json,
      req.user!.id,
      req.user!.name,
      now
    );

    addAuditLog(
      req.user!.name,
      req.user!.username,
      publishImmediately ? 'Reverted & published page' : 'Reverted page draft',
      page.title
    );

    const updated = db.prepare('SELECT * FROM pages WHERE id = ?').get(page.id);
    res.json({ page: mapPageRow(updated) });
  }
);

// =============================================================================
// SETTINGS & MENUS
// =============================================================================

app.get('/api/cms/settings', requireAuth, (_req, res) => {
  res.json(getSiteState('settings'));
});

app.put('/api/cms/settings/draft', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const current = getSiteState('settings');
  const nextSettings: SiteSettings = {
    ...current.draft,
    ...(req.body?.settings || {}),
  };
  if (!isSafeUrl(nextSettings.logoUrl) || !isSafeUrl(nextSettings.mapsUrl)) {
    res.status(400).json({ error: 'Invalid URL in settings.' });
    return;
  }

  const now = new Date().toISOString();
  const draftJson = JSON.stringify(nextSettings);
  const publishedJson = JSON.stringify(current.published);
  const hasUnpublished = draftJson !== publishedJson ? 1 : 0;

  db.prepare(
    'UPDATE site_state SET draft_json = ?, has_unpublished_changes = ?, updated_at = ? WHERE key = ?'
  ).run(draftJson, hasUnpublished, now, 'settings');

  addAuditLog(req.user!.name, req.user!.username, 'Saved draft site settings', 'Website Settings');
  res.json(getSiteState('settings'));
});

app.get('/api/cms/menus', requireAuth, (_req, res) => {
  res.json(getSiteState('menus'));
});

app.put('/api/cms/menus/draft', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const menus = req.body?.menus as MenusState;
  if (!menus || !Array.isArray(menus.header) || !Array.isArray(menus.footer)) {
    res.status(400).json({ error: 'Invalid menus structure.' });
    return;
  }

  const sanitized: MenusState = {
    header: menus.header.map((item) => ({
      ...item,
      label: String(item.label || '').trim(),
      href: isSafeUrl(String(item.href || '')) ? String(item.href || '').trim() : '#',
    })),
    footer: menus.footer.map((item) => ({
      ...item,
      label: String(item.label || '').trim(),
      href: isSafeUrl(String(item.href || '')) ? String(item.href || '').trim() : '#',
    })),
  };

  const current = getSiteState('menus');
  const now = new Date().toISOString();
  const draftJson = JSON.stringify(sanitized);
  const publishedJson = JSON.stringify(current.published);
  const hasUnpublished = draftJson !== publishedJson ? 1 : 0;

  db.prepare(
    'UPDATE site_state SET draft_json = ?, has_unpublished_changes = ?, updated_at = ? WHERE key = ?'
  ).run(draftJson, hasUnpublished, now, 'menus');

  addAuditLog(req.user!.name, req.user!.username, 'Updated draft navigation menus', 'Menus & Navigation');
  res.json(getSiteState('menus'));
});

// =============================================================================
// PUBLISH WORKFLOW (Protected against unauthorized publishing)
// =============================================================================

app.get('/api/cms/publish/status', requireAuth, (_req, res) => {
  const settingsState = getSiteState('settings');
  const menusState = getSiteState('menus');
  const pages = (db.prepare('SELECT * FROM pages ORDER BY is_homepage DESC, title ASC').all() as any[]).map(mapPageRow);
  const recentRevisions = db
    .prepare(
      `SELECT r.id, r.page_id, p.title as page_title, r.revision_type, r.note, r.created_by_name, r.created_at
       FROM page_revisions r
       JOIN pages p ON p.id = r.page_id
       ORDER BY r.created_at DESC
       LIMIT 25`
    )
    .all() as any[];

  res.json({
    settingsPending: settingsState.hasUnpublishedChanges,
    settingsPublishedAt: settingsState.publishedAt,
    menusPending: menusState.hasUnpublishedChanges,
    menusPublishedAt: menusState.publishedAt,
    pages: pages.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      status: p.status,
      visibility: p.visibility,
      hasUnpublishedChanges: p.hasUnpublishedChanges,
      updatedAt: p.updatedAt,
      publishedAt: p.publishedAt,
    })),
    recentRevisions: recentRevisions.map((r) => ({
      id: r.id,
      pageId: r.page_id,
      pageTitle: r.page_title,
      revisionType: r.revision_type,
      note: r.note,
      createdByName: r.created_by_name,
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/cms/publish', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const now = new Date().toISOString();
  const pageIds = Array.isArray(req.body?.pageIds) ? (req.body.pageIds as string[]) : null;
  const publishSettings = req.body?.publishSettings !== false;
  const publishMenus = req.body?.publishMenus !== false;
  const note = String(req.body?.note || 'Published live changes').trim().slice(0, 120);

  const publishedTargets: string[] = [];

  if (publishSettings) {
    const s = getSiteState('settings');
    if (s.hasUnpublishedChanges) {
      db.prepare(
        'UPDATE site_state SET published_json = draft_json, has_unpublished_changes = 0, published_at = ? WHERE key = ?'
      ).run(now, 'settings');
      publishedTargets.push('Site Settings');
    }
  }

  if (publishMenus) {
    const m = getSiteState('menus');
    if (m.hasUnpublishedChanges) {
      db.prepare(
        'UPDATE site_state SET published_json = draft_json, has_unpublished_changes = 0, published_at = ? WHERE key = ?'
      ).run(now, 'menus');
      publishedTargets.push('Menus');
    }
  }

  const allPages = db.prepare('SELECT * FROM pages').all() as any[];
  for (const p of allPages) {
    if (pageIds && !pageIds.includes(p.id)) continue;
    if (p.has_unpublished_changes || p.status === 'draft') {
      db.prepare(
        `UPDATE pages
         SET published_sections_json = draft_sections_json, has_unpublished_changes = 0, status = 'published', published_at = ?, updated_by = ?
         WHERE id = ?`
      ).run(now, req.user!.name, p.id);

      db.prepare(
        `INSERT INTO page_revisions (id, page_id, revision_type, note, sections_json, created_by, created_by_name, created_at)
         VALUES (?, ?, 'published', ?, ?, ?, ?, ?)`
      ).run(`rev-${crypto.randomUUID()}`, p.id, note, p.draft_sections_json, req.user!.id, req.user!.name, now);

      publishedTargets.push(`Page: ${p.title}`);
    }
  }

  addAuditLog(
    req.user!.name,
    req.user!.username,
    'Published changes to live site',
    publishedTargets.length > 0 ? publishedTargets.join(', ') : 'Site Sync'
  );

  res.json({
    ok: true,
    publishedAt: now,
    publishedTargets,
  });
});

// =============================================================================
// MEDIA LIBRARY
// =============================================================================

app.get('/api/cms/media', requireAuth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const type = String(req.query.type || 'all');

  const rows = db.prepare('SELECT * FROM media_assets ORDER BY is_built_in ASC, created_at DESC').all() as any[];
  let items = rows.map(mapMediaRow);
  if (type !== 'all') {
    items = items.filter((item) => item.mediaType === type);
  }
  if (q) {
    items = items.filter(
      (item) =>
        item.originalName.toLowerCase().includes(q) ||
        item.altText.toLowerCase().includes(q) ||
        item.mimeType.toLowerCase().includes(q)
    );
  }
  res.json({ media: items });
});

app.post('/api/cms/media', requireAuth, rawUploadParser, (req: AuthenticatedRequest, res) => {
  try {
    let buffer: Buffer;
    let originalName: string;
    let mimeType: string;
    let altText: string;

    if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
      originalName = decodeURIComponent(String(req.headers['x-file-name'] || 'upload.bin'));
      mimeType = String(req.headers['x-file-type'] || 'application/octet-stream');
      altText = decodeURIComponent(String(req.headers['x-alt-text'] || ''));
    } else if (req.body && typeof req.body === 'object' && req.body.base64) {
      buffer = Buffer.from(String(req.body.base64), 'base64');
      originalName = String(req.body.name || 'upload.bin');
      mimeType = String(req.body.mimeType || 'application/octet-stream');
      altText = String(req.body.altText || '');
    } else {
      res.status(400).json({ error: 'No file data received.' });
      return;
    }

    if (buffer.length > 25 * 1024 * 1024) {
      res.status(413).json({ error: 'File exceeds the 25MB upload limit.' });
      return;
    }

    const saved = saveUploadedBuffer(buffer, mimeType, originalName);
    const id = `med-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const cleanOrig = path.basename(originalName).slice(0, 160) || saved.filename;

    db.prepare(
      `INSERT INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, alt_text, uploaded_by, is_built_in, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(
      id,
      saved.filename,
      cleanOrig,
      saved.url,
      saved.mimeType,
      saved.mediaType,
      saved.sizeBytes,
      altText || cleanOrig.replace(/\.[^.]+$/, ''),
      req.user!.name,
      now
    );

    addAuditLog(req.user!.name, req.user!.username, 'Uploaded media file', cleanOrig);

    const created = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id);
    res.status(201).json({ asset: mapMediaRow(created) });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Upload failed.' });
  }
});

app.put(
  '/api/cms/media/:id/replace',
  requireAuth,
  requireRole(['admin', 'editor']),
  rawUploadParser,
  (req: AuthenticatedRequest, res) => {
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as any;
    if (!existing) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }

    try {
      let buffer: Buffer;
      let originalName: string;
      let mimeType: string;

      if (Buffer.isBuffer(req.body)) {
        buffer = req.body;
        originalName = decodeURIComponent(String(req.headers['x-file-name'] || existing.original_name));
        mimeType = String(req.headers['x-file-type'] || existing.mime_type);
      } else {
        res.status(400).json({ error: 'No replacement file data received.' });
        return;
      }

      const saved = saveUploadedBuffer(buffer, mimeType, originalName);

      // Clean up previous uploaded file on disk if it was not built-in
      if (!existing.is_built_in && existing.filename) {
        const oldPath = safeResolveUploadPath(existing.filename);
        if (oldPath && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      const cleanOrig = path.basename(originalName).slice(0, 160) || saved.filename;
      const oldUrl = existing.url;

      db.prepare(
        `UPDATE media_assets
         SET filename = ?, original_name = ?, url = ?, mime_type = ?, media_type = ?, size_bytes = ?, is_built_in = 0
         WHERE id = ?`
      ).run(saved.filename, cleanOrig, saved.url, saved.mimeType, saved.mediaType, saved.sizeBytes, existing.id);

      // Propagate new URL across pages draft sections & news if oldUrl was referenced
      if (oldUrl && oldUrl !== saved.url) {
        const allPages = db.prepare('SELECT id, draft_sections_json FROM pages').all() as any[];
        for (const p of allPages) {
          if (p.draft_sections_json.includes(oldUrl)) {
            const updatedJson = p.draft_sections_json.split(oldUrl).join(saved.url);
            db.prepare('UPDATE pages SET draft_sections_json = ?, has_unpublished_changes = 1 WHERE id = ?').run(
              updatedJson,
              p.id
            );
          }
        }
      }

      addAuditLog(req.user!.name, req.user!.username, 'Replaced media asset', `${existing.original_name} -> ${cleanOrig}`);

      const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(existing.id);
      res.json({ asset: mapMediaRow(updated) });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Replace failed.' });
    }
  }
);

app.patch('/api/cms/media/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }

  const altText = req.body?.altText !== undefined ? String(req.body.altText).trim() : existing.alt_text;
  const originalName =
    req.body?.originalName !== undefined ? String(req.body.originalName).trim() : existing.original_name;

  db.prepare('UPDATE media_assets SET alt_text = ?, original_name = ? WHERE id = ?').run(
    altText,
    originalName || existing.original_name,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(existing.id);
  res.json({ asset: mapMediaRow(updated) });
});

app.delete('/api/cms/media/:id', requireAuth, requireRole(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }

  if (!existing.is_built_in && existing.filename) {
    const filePath = safeResolveUploadPath(existing.filename);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  db.prepare('DELETE FROM media_assets WHERE id = ?').run(existing.id);
  addAuditLog(req.user!.name, req.user!.username, 'Deleted media asset', existing.original_name);
  res.json({ ok: true });
});

// =============================================================================
// ANNOUNCEMENTS
// =============================================================================

app.get('/api/cms/announcements', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC').all() as any[];
  res.json({ announcements: rows.map(mapAnnouncementRow) });
});

app.post('/api/cms/announcements', requireAuth, (req: AuthenticatedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  const body = String(req.body?.body || '').trim();
  const category = String(req.body?.category || 'General').trim();
  const pinned = Boolean(req.body?.pinned);
  const requestedStatus = req.body?.status === 'published' ? 'published' : 'draft';
  const status = req.user!.role === 'contributor' ? 'draft' : requestedStatus;

  if (!title || !body) {
    res.status(400).json({ error: 'Title and announcement message are required.' });
    return;
  }

  const id = `ann-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO announcements (id, title, body, category, pinned, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, title, body, category, pinned ? 1 : 0, status, now, now);

  addAuditLog(req.user!.name, req.user!.username, 'Created announcement', title);
  const created = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  res.status(201).json({ announcement: mapAnnouncementRow(created) });
});

app.patch('/api/cms/announcements/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Announcement not found.' });
    return;
  }

  if (req.body?.status === 'published' && req.user!.role === 'contributor') {
    res.status(403).json({ error: 'Contributors cannot publish announcements directly.' });
    return;
  }

  const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
  const body = req.body?.body !== undefined ? String(req.body.body).trim() : existing.body;
  const category = req.body?.category !== undefined ? String(req.body.category).trim() : existing.category;
  const pinned = req.body?.pinned !== undefined ? Boolean(req.body.pinned) : Boolean(existing.pinned);
  const status =
    req.body?.status === 'published' || req.body?.status === 'draft' ? req.body.status : existing.status;

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE announcements SET title = ?, body = ?, category = ?, pinned = ?, status = ?, updated_at = ? WHERE id = ?'
  ).run(title, body, category, pinned ? 1 : 0, status, now, existing.id);

  addAuditLog(req.user!.name, req.user!.username, 'Updated announcement', title);
  const updated = db.prepare('SELECT * FROM announcements WHERE id = ?').get(existing.id);
  res.json({ announcement: mapAnnouncementRow(updated) });
});

app.delete(
  '/api/cms/announcements/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  (req: AuthenticatedRequest, res) => {
    const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(req.params.id) as any;
    if (!existing) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    db.prepare('DELETE FROM announcements WHERE id = ?').run(existing.id);
    addAuditLog(req.user!.name, req.user!.username, 'Deleted announcement', existing.title);
    res.json({ ok: true });
  }
);

// =============================================================================
// NEWS & EVENTS
// =============================================================================

app.get('/api/cms/news-events', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM news_events ORDER BY event_date DESC, created_at DESC').all() as any[];
  res.json({ newsEvents: rows.map(mapNewsRow) });
});

app.post('/api/cms/news-events', requireAuth, (req: AuthenticatedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  const summary = String(req.body?.summary || '').trim();
  const body = String(req.body?.body || summary).trim();
  const category = req.body?.category === 'event' ? 'event' : 'news';
  const eventDate = String(req.body?.eventDate || new Date().toISOString().slice(0, 10));
  const location = String(req.body?.location || '').trim();
  const imageUrl = isSafeUrl(String(req.body?.imageUrl || '')) ? String(req.body?.imageUrl || '').trim() : '';
  const requestedStatus = req.body?.status === 'published' ? 'published' : 'draft';
  const status = req.user!.role === 'contributor' ? 'draft' : requestedStatus;

  if (!title || !summary) {
    res.status(400).json({ error: 'Title and summary are required.' });
    return;
  }

  const id = `news-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO news_events (id, title, summary, body, category, event_date, location, image_url, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, title, summary, body, category, eventDate, location, imageUrl, status, now, now);

  addAuditLog(req.user!.name, req.user!.username, `Created ${category}`, title);
  const created = db.prepare('SELECT * FROM news_events WHERE id = ?').get(id);
  res.status(201).json({ item: mapNewsRow(created) });
});

app.patch('/api/cms/news-events/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM news_events WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'News/Event item not found.' });
    return;
  }

  if (req.body?.status === 'published' && req.user!.role === 'contributor') {
    res.status(403).json({ error: 'Contributors cannot publish news or events directly.' });
    return;
  }

  const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
  const summary = req.body?.summary !== undefined ? String(req.body.summary).trim() : existing.summary;
  const body = req.body?.body !== undefined ? String(req.body.body).trim() : existing.body;
  const category = req.body?.category === 'event' || req.body?.category === 'news' ? req.body.category : existing.category;
  const eventDate = req.body?.eventDate !== undefined ? String(req.body.eventDate) : existing.event_date;
  const location = req.body?.location !== undefined ? String(req.body.location).trim() : existing.location;
  const imageUrl =
    req.body?.imageUrl !== undefined && isSafeUrl(String(req.body.imageUrl))
      ? String(req.body.imageUrl).trim()
      : existing.image_url;
  const status =
    req.body?.status === 'published' || req.body?.status === 'draft' ? req.body.status : existing.status;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE news_events
     SET title = ?, summary = ?, body = ?, category = ?, event_date = ?, location = ?, image_url = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(title, summary, body, category, eventDate, location, imageUrl, status, now, existing.id);

  addAuditLog(req.user!.name, req.user!.username, `Updated ${category}`, title);
  const updated = db.prepare('SELECT * FROM news_events WHERE id = ?').get(existing.id);
  res.json({ item: mapNewsRow(updated) });
});

app.delete(
  '/api/cms/news-events/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  (req: AuthenticatedRequest, res) => {
    const existing = db.prepare('SELECT * FROM news_events WHERE id = ?').get(req.params.id) as any;
    if (!existing) {
      res.status(404).json({ error: 'Item not found.' });
      return;
    }
    db.prepare('DELETE FROM news_events WHERE id = ?').run(existing.id);
    addAuditLog(req.user!.name, req.user!.username, 'Deleted news/event item', existing.title);
    res.json({ ok: true });
  }
);

// =============================================================================
// USER MANAGEMENT (Admin Only)
// =============================================================================

app.get('/api/cms/users', requireAuth, requireRole(['admin']), (_req, res) => {
  const rows = db
    .prepare('SELECT id, name, username, role, active, created_at, last_login_at FROM users ORDER BY created_at ASC')
    .all() as any[];
  const users: UserRecord[] = rows.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    role: u.role,
    active: Boolean(u.active),
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at,
  }));
  res.json({ users });
});

app.post('/api/cms/users', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const name = String(req.body?.name || '').trim();
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || '');
  const role: UserRole = ['admin', 'editor', 'contributor'].includes(req.body?.role) ? req.body.role : 'editor';

  if (name.length < 2 || !isValidUsername(username) || password.length < 8) {
    res.status(400).json({
      error:
        'Name, valid username (3-40 chars: letters, numbers, dots, underscores, or hyphens), and password (min 8 chars) are required.',
    });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    res.status(409).json({ error: 'A staff account with that username already exists.' });
    return;
  }

  const id = `usr-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO users (id, name, username, password_hash, role, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
  ).run(id, name, username, hashPassword(password), role, now);

  addAuditLog(req.user!.name, req.user!.username, `Created ${role} user`, username);

  res.status(201).json({
    user: {
      id,
      name,
      username,
      role,
      active: true,
      createdAt: now,
      lastLoginAt: null,
    },
  });
});

app.patch('/api/cms/users/:id', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
  const role: UserRole =
    req.body?.role && ['admin', 'editor', 'contributor'].includes(req.body.role) ? req.body.role : existing.role;
  const active = req.body?.active !== undefined ? Boolean(req.body.active) : Boolean(existing.active);
  const newPassword = req.body?.password ? String(req.body.password) : null;

  if (existing.id === req.user!.id && (!active || role !== 'admin')) {
    res.status(400).json({ error: 'You cannot deactivate or demote your own admin account.' });
    return;
  }

  if (newPassword && newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }

  const passwordHash = newPassword ? hashPassword(newPassword) : existing.password_hash;
  db.prepare('UPDATE users SET name = ?, role = ?, active = ?, password_hash = ? WHERE id = ?').run(
    name,
    role,
    active ? 1 : 0,
    passwordHash,
    existing.id
  );

  if (!active) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
  }

  addAuditLog(req.user!.name, req.user!.username, 'Updated user account', existing.username);
  const updated = db
    .prepare('SELECT id, name, username, role, active, created_at, last_login_at FROM users WHERE id = ?')
    .get(existing.id) as any;

  res.json({
    user: {
      id: updated.id,
      name: updated.name,
      username: updated.username,
      role: updated.role,
      active: Boolean(updated.active),
      createdAt: updated.created_at,
      lastLoginAt: updated.last_login_at,
    },
  });
});

app.delete('/api/cms/users/:id', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (existing.id === req.user!.id) {
    res.status(400).json({ error: 'You cannot delete your own account while signed in.' });
    return;
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(existing.id);
  addAuditLog(req.user!.name, req.user!.username, 'Deleted user account', existing.username);
  res.json({ ok: true });
});

// =============================================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC SPA SERVING
// =============================================================================

async function startServer(): Promise<void> {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Springout Private Schools CMS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
