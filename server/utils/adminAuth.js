const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const scryptAsync = promisify(scrypt);
const sessionCookieName = 'church_admin_session';
const sessionDurationSeconds = 60 * 60 * 12;

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

async function verifyPassword(password, passwordHash) {
  const [algorithm, saltValue, hashValue, ...extra] = String(passwordHash || '').split('$');
  if (algorithm !== 'scrypt' || !saltValue || !hashValue || extra.length) return false;

  try {
    const salt = Buffer.from(saltValue, 'base64url');
    const expected = Buffer.from(hashValue, 'base64url');
    if (salt.length !== 16 || expected.length !== 64) return false;
    const actual = await scryptAsync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function createSessionToken() {
  return randomBytes(32).toString('base64url');
}

function hashSessionToken(token) {
  return createHash('sha256').update(token).digest();
}

function readSessionToken(req) {
  const cookieHeader = req.headers.cookie || '';
  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== sessionCookieName) continue;
    const value = cookie.slice(separator + 1).trim();
    return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  }
  return null;
}

function sessionCookie(token, production) {
  return [
    `${sessionCookieName}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${sessionDurationSeconds}`,
    ...(production ? ['Secure'] : []),
  ].join('; ');
}

function clearSessionCookie(production) {
  return [
    `${sessionCookieName}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
    ...(production ? ['Secure'] : []),
  ].join('; ');
}

async function findAdminSession(req, database) {
  const token = readSessionToken(req);
  if (!token) return null;
  const result = await database.query(
    `SELECT users.id, users.username
       FROM admin_sessions AS sessions
       JOIN admin_users AS users ON users.id = sessions.admin_user_id
      WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()`,
    [hashSessionToken(token)],
  );
  return result.rows[0] || null;
}

function setNoIndexHeaders(req, res, next) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Cache-Control', 'no-store');
  if (next) next();
}

function requireSameOrigin(req, res, next) {
  const origin = req.get('origin');
  const host = req.get('host');
  if (!origin || !host) {
    return res.status(403).json({ error: 'This request is not allowed.' });
  }

  try {
    if (new URL(origin).host !== host || req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({ error: 'This request is not allowed.' });
    }
  } catch {
    return res.status(403).json({ error: 'This request is not allowed.' });
  }
  return next();
}

module.exports = {
  clearSessionCookie,
  createSessionToken,
  findAdminSession,
  hashPassword,
  hashSessionToken,
  readSessionToken,
  requireSameOrigin,
  sessionCookie,
  sessionDurationSeconds,
  setNoIndexHeaders,
  verifyPassword,
};
