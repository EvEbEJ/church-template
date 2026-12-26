const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const { createAdminRouter } = require('./admin');
const {
  hashPassword,
  hashSessionToken,
  sessionCookie,
} = require('../utils/adminAuth');

test('production admin session cookies are Secure', () => {
  assert.match(sessionCookie('a'.repeat(43), true), /; Secure$/);
});

test('admin APIs require a same-origin login and a server-side session', async (t) => {
  const password = 'a-long-test-password';
  const passwordHash = await hashPassword(password);
  let session = null;
  const admin = { id: '1', username: 'editor', password_hash: passwordHash };
  const database = {
    async query(query, values = []) {
      if (query.includes('FROM admin_users WHERE username = $1')) {
        return { rows: values[0] === admin.username ? [admin] : [] };
      }
      if (query.includes('INSERT INTO admin_sessions')) {
        session = { token_hash: values[0], admin_user_id: values[1] };
        return { rows: [] };
      }
      if (query.includes('FROM admin_sessions AS sessions')) {
        return session && session.token_hash.equals(values[0])
          ? { rows: [{ id: admin.id, username: admin.username }] }
          : { rows: [] };
      }
      if (query.includes('DELETE FROM admin_sessions')) {
        if (session && session.token_hash.equals(values[0])) session = null;
        return { rows: [] };
      }
      throw new Error(`Unexpected query: ${query}`);
    },
  };

  const app = express();
  app.use('/api/admin', createAdminRouter(database, { production: false }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const origin = `http://127.0.0.1:${server.address().port}`;
  const request = (path, options = {}) => fetch(`${origin}/api/admin${path}`, options);
  const unauthorized = await request('/content');
  assert.equal(unauthorized.status, 401);
  assert.match(unauthorized.headers.get('x-robots-tag'), /noindex/);

  const csrf = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.example' },
    body: JSON.stringify({ username: 'editor', password }),
  });
  assert.equal(csrf.status, 403);

  const invalidLogin = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ username: 'editor', password: 'not-the-password' }),
  });
  assert.equal(invalidLogin.status, 401);

  const login = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ username: 'editor', password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.doesNotMatch(cookie, /Secure/);
  const token = cookie.match(/=([^;]+)/)[1];
  assert.equal(session.token_hash.equals(hashSessionToken(token)), true);

  const protectedUnknown = await request('/content', { headers: { Cookie: cookie } });
  assert.equal(protectedUnknown.status, 404);

  const logout = await request('/auth/logout', {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie },
  });
  assert.equal(logout.status, 204);
  const afterLogout = await request('/content', { headers: { Cookie: cookie } });
  assert.equal(afterLogout.status, 401);
});
