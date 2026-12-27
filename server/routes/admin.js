const express = require('express');
const { createHash } = require('node:crypto');
const {
  clearSessionCookie,
  createSessionToken,
  findAdminSession,
  hashSessionToken,
  readSessionToken,
  requireSameOrigin,
  sessionCookie,
  sessionDurationSeconds,
  setNoIndexHeaders,
  verifyPassword,
} = require('../utils/adminAuth');
const { validateContent } = require('../utils/contentValidation');
const { createAdminPagesHandlers } = require('../controllers/pagesController');

const contentTypes = new Set(['sermons', 'posts']);
const contentStatuses = new Set(['draft', 'published']);

function readContentRows(database, type) {
  return database.prepare(`
    SELECT content_json, status, source FROM content_items
    WHERE type = ? AND status != 'deleted'
    ORDER BY updated_at DESC, slug ASC
  `).all(type).map(({ content_json, status, source }) => ({
    ...JSON.parse(content_json),
    status,
    source,
  }));
}

function createAdminRouter(database, { production = process.env.NODE_ENV === 'production' } = {}) {
  const router = express.Router();
  const pageHandlers = createAdminPagesHandlers(database);
  const consumeLoginAttempt = database.transaction((clientKey, now) => {
    const windowMs = 15 * 60 * 1000;
    database.prepare('DELETE FROM admin_login_attempts WHERE window_started_at <= ?')
      .run(now - windowMs);
    const existing = database.prepare(
      'SELECT window_started_at, attempts FROM admin_login_attempts WHERE client_key = ?',
    ).get(clientKey);
    if (!existing || now - existing.window_started_at >= windowMs) {
      database.prepare(`
        INSERT INTO admin_login_attempts (client_key, window_started_at, attempts)
        VALUES (?, ?, 1)
        ON CONFLICT(client_key) DO UPDATE SET window_started_at = excluded.window_started_at, attempts = 1
      `).run(clientKey, now);
      return { allowed: true, remaining: 4, reset: 900 };
    }
    const reset = Math.max(0, Math.ceil((existing.window_started_at + windowMs - now) / 1000));
    if (existing.attempts >= 5) return { allowed: false, remaining: 0, reset };
    database.prepare('UPDATE admin_login_attempts SET attempts = attempts + 1 WHERE client_key = ?')
      .run(clientKey);
    return { allowed: true, remaining: 4 - existing.attempts, reset };
  }).immediate;
  const loginRateLimiter = (req, res, next) => {
    const clientKey = createHash('sha256').update(req.ip || req.socket.remoteAddress || 'unknown').digest('hex');
    const now = Date.now();
    try {
      const limit = consumeLoginAttempt(clientKey, now);
      res.setHeader('RateLimit-Policy', '5;w=900');
      res.setHeader('RateLimit', `limit=5, remaining=${limit.remaining}, reset=${limit.reset}`);
      if (!limit.allowed) {
        return res.status(429).json({ error: 'Too many sign-in attempts. Please try again later.' });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };

  router.use(setNoIndexHeaders);
  router.use(express.json({ limit: '100kb' }));
  router.get('/auth/session', async (req, res, next) => {
    try {
      const admin = await findAdminSession(req, database);
      if (!admin) return res.status(401).json({ authenticated: false });
      return res.json({ authenticated: true, user: { username: admin.username } });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/auth/login', loginRateLimiter, requireSameOrigin, async (req, res, next) => {
    const { username, password } = req.body || {};
    if (
      typeof username !== 'string'
      || username.length > 64
      || typeof password !== 'string'
      || password.length > 1024
    ) {
      return res.status(400).json({ error: 'Enter a valid username and password.' });
    }

    try {
      const admin = database.prepare(
        'SELECT id, username, password_hash FROM admin_users WHERE username = ?',
      ).get(username.trim().toLowerCase());
      if (!admin || !(await verifyPassword(password, admin.password_hash))) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      const token = createSessionToken();
      database.prepare(
        `INSERT INTO admin_sessions (token_hash, admin_user_id, expires_at)
         VALUES (?, ?, ?)`,
      ).run(hashSessionToken(token), admin.id, Math.floor(Date.now() / 1000) + sessionDurationSeconds);
      res.setHeader('Set-Cookie', sessionCookie(token, production));
      return res.json({ authenticated: true, user: { username: admin.username } });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/auth/logout', requireSameOrigin, async (req, res, next) => {
    const token = readSessionToken(req);
    try {
      if (token) {
        database.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashSessionToken(token));
      }
      res.setHeader('Set-Cookie', clearSessionCookie(production));
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  router.use(async (req, res, next) => {
    try {
      req.admin = findAdminSession(req, database);
      if (!req.admin) return res.status(401).json({ error: 'Authentication required.' });
      return next();
    } catch (error) {
      return next(error);
    }
  });

  router.get('/pages', pageHandlers.getPages);
  router.get('/pages/:slug/preview', pageHandlers.getPreview);
  router.get('/pages/:slug', pageHandlers.getPage);
  router.put('/pages/:slug/draft', requireSameOrigin, pageHandlers.saveDraft);
  router.post('/pages/:slug/publish', requireSameOrigin, pageHandlers.publishPage);

  router.get('/content/:type', (req, res) => {
    if (!contentTypes.has(req.params.type)) return res.status(404).json({ error: 'Not found' });
    return res.json({ items: readContentRows(database, req.params.type) });
  });

  router.get('/content/:type/:slug', (req, res) => {
    const { type, slug } = req.params;
    if (!contentTypes.has(type)) return res.status(404).json({ error: 'Not found' });
    const row = database.prepare(`
      SELECT content_json, status, source FROM content_items
      WHERE type = ? AND slug = ? AND status != 'deleted'
    `).get(type, slug);
    if (!row) return res.status(404).json({ error: 'Not found' });
    return res.json({
      item: { ...JSON.parse(row.content_json), status: row.status, source: row.source },
    });
  });

  router.post('/content/:type', requireSameOrigin, (req, res, next) => {
    const { type } = req.params;
    const { content, status } = req.body || {};
    if (!contentTypes.has(type)) return res.status(404).json({ error: 'Not found' });
    if (!contentStatuses.has(status)) {
      return res.status(400).json({ error: 'Choose draft or published status.' });
    }
    const validation = validateContent(type, content);
    if (Object.keys(validation.errors).length) {
      return res.status(400).json({ error: 'Please correct the content fields.', fields: validation.errors });
    }
    try {
      database.prepare(`
        INSERT INTO content_items (type, slug, status, source, content_json)
        VALUES (?, ?, ?, 'admin', ?)
      `).run(type, content.slug, status, JSON.stringify(validation.data));
      return res.status(201).json({ item: { ...validation.data, status, source: 'admin' } });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' || error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'That slug is already in use.' });
      }
      return next(error);
    }
  });

  router.put('/content/:type/:slug', requireSameOrigin, (req, res, next) => {
    const { type, slug } = req.params;
    const { content, status } = req.body || {};
    if (!contentTypes.has(type)) return res.status(404).json({ error: 'Not found' });
    if (!contentStatuses.has(status)) {
      return res.status(400).json({ error: 'Choose draft or published status.' });
    }
    const validation = validateContent(type, content, { slug });
    if (Object.keys(validation.errors).length) {
      return res.status(400).json({ error: 'Please correct the content fields.', fields: validation.errors });
    }
    try {
      const result = database.prepare(`
        UPDATE content_items
        SET content_json = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE type = ? AND slug = ? AND status != 'deleted'
      `).run(JSON.stringify(validation.data), status, type, slug);
      if (!result.changes) return res.status(404).json({ error: 'Not found' });
      const source = database.prepare('SELECT source FROM content_items WHERE type = ? AND slug = ?')
        .get(type, slug).source;
      return res.json({ item: { ...validation.data, status, source } });
    } catch (error) {
      return next(error);
    }
  });

  router.delete('/content/:type/:slug', requireSameOrigin, (req, res) => {
    const { type, slug } = req.params;
    if (!contentTypes.has(type)) return res.status(404).json({ error: 'Not found' });
    const result = database.prepare(`
      UPDATE content_items SET status = 'deleted', updated_at = CURRENT_TIMESTAMP
      WHERE type = ? AND slug = ? AND status != 'deleted'
    `).run(type, slug);
    if (!result.changes) return res.status(404).json({ error: 'Not found' });
    return res.status(204).end();
  });

  router.use((req, res) => res.status(404).json({ error: 'Not found' }));
  return router;
}

module.exports = { createAdminRouter };
