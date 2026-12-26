const express = require('express');
const rateLimit = require('express-rate-limit');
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

function createAdminRouter(database, { production = process.env.NODE_ENV === 'production' } = {}) {
  const router = express.Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Please try again later.' },
  });

  router.use(setNoIndexHeaders);
  router.use(express.json({ limit: '10kb' }));
  router.get('/auth/session', async (req, res, next) => {
    try {
      const admin = await findAdminSession(req, database);
      if (!admin) return res.status(401).json({ authenticated: false });
      return res.json({ authenticated: true, user: { username: admin.username } });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/auth/login', loginLimiter, requireSameOrigin, async (req, res, next) => {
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
      const result = await database.query(
        'SELECT id, username, password_hash FROM admin_users WHERE username = $1',
        [username.trim().toLowerCase()],
      );
      const admin = result.rows[0];
      if (!admin || !(await verifyPassword(password, admin.password_hash))) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      const token = createSessionToken();
      await database.query(
        `INSERT INTO admin_sessions (token_hash, admin_user_id, expires_at)
         VALUES ($1, $2, NOW() + ($3::int * INTERVAL '1 second'))`,
        [hashSessionToken(token), admin.id, sessionDurationSeconds],
      );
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
        await database.query('DELETE FROM admin_sessions WHERE token_hash = $1', [
          hashSessionToken(token),
        ]);
      }
      res.setHeader('Set-Cookie', clearSessionCookie(production));
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  router.use(async (req, res, next) => {
    try {
      req.admin = await findAdminSession(req, database);
      if (!req.admin) return res.status(401).json({ error: 'Authentication required.' });
      return next();
    } catch (error) {
      return next(error);
    }
  });

  router.use((req, res) => res.status(404).json({ error: 'Not found' }));
  return router;
}

module.exports = { createAdminRouter };
