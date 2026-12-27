const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { openDatabase, resolveDatabasePath } = require('../db');
const { runMigrations } = require('../scripts/migrate');
const { createBackup } = require('../scripts/backup');
const { hashPassword, hashSessionToken, sessionCookie } = require('../utils/adminAuth');

async function getAvailablePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

async function startServerProcess(databasePath) {
  const port = await getAvailablePort();
  const child = spawn(process.execPath, [path.join(__dirname, '../index.js')], {
    env: {
      ...process.env,
      DATABASE_PATH: databasePath,
      NODE_ENV: 'development',
      PORT: String(port),
    },
    stdio: 'ignore',
  });
  const origin = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 10_000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`Server exited during startup (${child.exitCode ?? child.signalCode}).`);
    }
    try {
      const response = await fetch(`${origin}/api/admin/auth/session`);
      if (response.status === 401) return { child, origin };
      throw new Error(`Unexpected server readiness status: ${response.status}`);
    } catch (error) {
      if (error.message.startsWith('Unexpected server')) {
        await stopServerProcess(child);
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  await stopServerProcess(child);
  throw new Error('Server did not become ready before timeout.');
}

async function stopServerProcess(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill('SIGTERM');
  await exited;
}

test('SQLite connection enables foreign keys, WAL, busy timeout, and safe path checks', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'church-sqlite-config-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.symlinkSync(path.resolve(__dirname, '../../client/public'), path.join(directory, 'public-link'));
  const database = openDatabase(path.join(directory, 'app.sqlite3'));
  t.after(() => database.close());

  assert.equal(database.pragma('foreign_keys', { simple: true }), 1);
  assert.equal(database.pragma('journal_mode', { simple: true }), 'wal');
  assert.equal(database.pragma('busy_timeout', { simple: true }), 5000);
  assert.throws(() => resolveDatabasePath('../client/public/database.sqlite3'), /outside client public/);
  assert.throws(() => resolveDatabasePath('../client/dist/database.sqlite3'), /outside client public/);
  assert.throws(
    () => resolveDatabasePath(path.join(directory, 'public-link', 'database.sqlite3')),
    /outside client public/,
  );
});

test('SQLite migrations are repeatable and enforce relational constraints', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'church-sqlite-migrations-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const database = openDatabase(path.join(directory, 'app.sqlite3'));
  t.after(() => database.close());

  assert.deepEqual(runMigrations(database), [
    '001_admin_auth.sql',
    '002_content_items.sql',
    '003_editable_pages.sql',
  ]);
  assert.deepEqual(runMigrations(database), []);
  assert.throws(
    () => database.prepare('INSERT INTO admin_sessions (token_hash, admin_user_id, expires_at) VALUES (?, ?, ?)')
      .run(Buffer.alloc(32), 999, 0),
    /FOREIGN KEY constraint failed/,
  );
  assert.throws(
    () => database.prepare(`
      INSERT INTO content_items (type, slug, status, source, content_json)
      VALUES ('sermons', 'bad-json', 'draft', 'admin', '{')
    `).run(),
    /CHECK constraint failed/,
  );
  assert.throws(
    () => database.prepare(`
      INSERT INTO editable_pages (slug, published_json)
      VALUES ('bad-json', '{')
    `).run(),
    /CHECK constraint failed/,
  );
});

test('real SQLite auth survives restart, rate limits logins, and supports online backup', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'church-admin-auth-'));
  const databasePath = path.join(directory, 'app.sqlite3');
  const backupPath = path.join(directory, 'backup.sqlite3');
  let database = null;
  let server = null;
  t.after(async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      await stopServerProcess(server);
    }
    if (database?.open) database.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  database = openDatabase(databasePath);
  runMigrations(database);
  database.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)')
    .run('editor', await hashPassword('a-long-test-password'));

  let origin;
  ({ child: server, origin } = await startServerProcess(databasePath));
  let request = (route, options = {}) => fetch(`${origin}/api/admin${route}`, options);
  const unauthorized = await request('/content');
  assert.equal(unauthorized.status, 401);
  assert.match(unauthorized.headers.get('x-robots-tag'), /noindex/);

  const csrf = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.example' },
    body: JSON.stringify({ username: 'editor', password: 'a-long-test-password' }),
  });
  assert.equal(csrf.status, 403);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const invalid = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ username: 'editor', password: 'wrong-password' }),
    });
    assert.equal(invalid.status, 401);
  }

  const login = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ username: 'editor', password: 'a-long-test-password' }),
  });
  assert.equal(login.status, 200);
  assert.match(login.headers.get('RateLimit-Policy'), /5/);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.doesNotMatch(cookie, /Secure/);
  const token = cookie.match(/=([^;]+)/)[1];
  const storedSession = database.prepare('SELECT token_hash FROM admin_sessions').get();
  assert.equal(storedSession.token_hash.equals(hashSessionToken(token)), true);

  const limited = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ username: 'editor', password: 'a-long-test-password' }),
  });
  assert.equal(limited.status, 429);
  assert.match(limited.headers.get('RateLimit'), /^limit=5, remaining=0, reset=\d+$/);

  await createBackup(backupPath, databasePath);
  await assert.rejects(createBackup(backupPath, databasePath), /already exists/);
  await assert.rejects(createBackup(databasePath, databasePath), /must differ/);
  await assert.rejects(
    createBackup(path.join(directory, 'missing.sqlite3'), path.join(directory, 'missing-source.sqlite3')),
    /existing database file/,
  );
  await assert.rejects(
    createBackup(path.resolve(__dirname, '../../client/public/backup.sqlite3'), databasePath),
    /outside client public/,
  );
  const backupDatabase = openDatabase(backupPath);
  assert.equal(backupDatabase.prepare('SELECT COUNT(*) AS count FROM admin_sessions').get().count, 1);
  backupDatabase.close();

  await stopServerProcess(server);
  server = null;
  database.close();
  database = null;
  database = openDatabase(databasePath);
  assert.deepEqual(runMigrations(database), []);
  ({ child: server, origin } = await startServerProcess(databasePath));
  request = (route, options = {}) => fetch(`${origin}/api/admin${route}`, options);

  const sessionAfterRestart = await request('/auth/session', { headers: { Cookie: cookie } });
  assert.equal(sessionAfterRestart.status, 200);
  assert.deepEqual(await sessionAfterRestart.json(), {
    authenticated: true,
    user: { username: 'editor' },
  });

  const publicPages = await fetch(`${origin}/api/pages`);
  const pageIndex = await publicPages.json();
  assert.equal(publicPages.status, 200);
  assert.deepEqual(pageIndex, [
    { slug: 'about', title: 'About Us' },
    { slug: 'beliefs', title: 'What We Believe' },
    { slug: 'ministries', title: 'Find Your Place' },
    { slug: 'plan-your-visit', title: 'Plan Your Visit' },
  ]);
  const pageBeforeDraft = await fetch(`${origin}/api/pages/about`).then((response) => response.json());
  const adminPage = await request('/pages/about', { headers: { Cookie: cookie } });
  const adminPageResult = await adminPage.json();
  assert.equal(adminPage.status, 200);
  assert.equal(adminPageResult.status, 'published');
  assert.ok(adminPageResult.fields.some((field) => field.label === 'Block 2 · Link label'));
  assert.equal((await fetch(`${origin}/api/admin/pages/about/preview`)).status, 401);

  const noOriginPageSave = await request('/pages/about/draft', {
    method: 'PUT',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { '["title"]': 'Not allowed' } }),
  });
  assert.equal(noOriginPageSave.status, 403);
  const invalidLayoutChange = await request('/pages/about/draft', {
    method: 'PUT',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { '["variant"]': 'guide' } }),
  });
  assert.equal(invalidLayoutChange.status, 400);

  const pageFields = Object.fromEntries(
    adminPageResult.fields.map(({ id, value }) => [id, value]),
  );
  pageFields['["title"]'] = 'Admin Draft About';
  pageFields['["blocks",0,"body",0]'] = 'Text saved in a page draft.';
  const savePageDraft = await request('/pages/about/draft', {
    method: 'PUT',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: pageFields }),
  });
  const pageDraftResult = await savePageDraft.json();
  assert.equal(savePageDraft.status, 200);
  assert.equal(pageDraftResult.status, 'draft');
  assert.equal(pageDraftResult.page.title, 'Admin Draft About');
  assert.deepEqual(pageDraftResult.page.blocks.map((block) => block.type), pageBeforeDraft.blocks.map((block) => block.type));
  const publicDuringDraft = await fetch(`${origin}/api/pages/about`).then((response) => response.json());
  assert.equal(publicDuringDraft.title, pageBeforeDraft.title);
  assert.equal(publicDuringDraft.blocks[0].body[0], pageBeforeDraft.blocks[0].body[0]);
  const pagePreviewResponse = await request('/pages/about/preview', { headers: { Cookie: cookie } });
  const pagePreview = await pagePreviewResponse.json();
  assert.equal(pagePreviewResponse.status, 200);
  assert.equal(pagePreview.page.title, 'Admin Draft About');
  assert.equal(pagePreview.page.blocks[0].body[0], 'Text saved in a page draft.');

  const { importLegacyPages } = require('../scripts/importPages');
  assert.equal(importLegacyPages(database), 0);
  const preservedPageDraft = await request('/pages/about', { headers: { Cookie: cookie } }).then((response) => response.json());
  assert.equal(preservedPageDraft.page.title, 'Admin Draft About');

  const noOriginPublish = await request('/pages/about/publish', {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(noOriginPublish.status, 403);
  const publishPage = await request('/pages/about/publish', {
    method: 'POST',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(publishPage.status, 200);
  const publicAfterPublish = await fetch(`${origin}/api/pages/about`).then((response) => response.json());
  const indexAfterPublish = await fetch(`${origin}/api/pages`).then((response) => response.json());
  assert.equal(publicAfterPublish.title, 'Admin Draft About');
  assert.equal(publicAfterPublish.blocks[0].body[0], 'Text saved in a page draft.');
  assert.equal(indexAfterPublish[0].title, 'Admin Draft About');
  assert.equal(importLegacyPages(database), 0);
  assert.equal(
    (await fetch(`${origin}/api/pages/about`).then((response) => response.json())).title,
    'Admin Draft About',
  );
  assert.equal((await request('/pages/about/preview', { headers: { Cookie: cookie } })).status, 404);

  const draft = {
    slug: 'admin-created-draft',
    title: 'Admin Created Draft',
    date: '2026-12-12',
    summary: 'A draft that should stay private.',
    image: '/images/worship.jpg',
    imageAlt: 'A church gathering',
    category: 'Private draft category',
    tags: ['hope'],
    speaker: 'Editor',
    scripture: 'John 1:1',
    mediaType: 'video',
    mediaUrl: '/sermons/admin-created-draft',
    body: [{
      type: 'richText',
      heading: 'Formatted',
      body: [{
        type: 'paragraph',
        children: [
          { text: 'bold', bold: true },
          { text: ' italic', italic: true },
          { text: ' link', href: 'https://example.com/sermon' },
        ],
      }],
    }],
  };
  const noOrigin = await request('/content/sermons', {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: draft, status: 'draft' }),
  });
  assert.equal(noOrigin.status, 403);

  const createDraft = await request('/content/sermons', {
    method: 'POST',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: draft, status: 'draft' }),
  });
  assert.equal(createDraft.status, 201);
  assert.deepEqual((await createDraft.json()).item.body, draft.body);

  const publicDraftListing = await fetch(`${origin}/api/sermons?category=Private%20draft%20category`);
  const publicDraftResult = await publicDraftListing.json();
  assert.equal(publicDraftResult.total, 0);
  assert.deepEqual(publicDraftResult.facets.categories.includes('Private draft category'), false);
  assert.equal((await fetch(`${origin}/api/sermons/${draft.slug}`)).status, 404);
  const publicBeforePublish = await fetch(`${origin}/api/sermons/hope-for-the-journey`);
  const beforePublishDetail = await publicBeforePublish.json();
  assert.equal(beforePublishDetail.related.some((item) => item.slug === draft.slug), false);
  assert.notEqual(beforePublishDetail.prev?.slug, draft.slug);

  const reopenDraft = await request(`/content/sermons/${draft.slug}`, { headers: { Cookie: cookie } });
  const reopened = await reopenDraft.json();
  assert.equal(reopenDraft.status, 200);
  assert.deepEqual(reopened.item.body, draft.body);

  const publishDraft = await request(`/content/sermons/${draft.slug}`, {
    method: 'PUT',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: draft, status: 'published' }),
  });
  assert.equal(publishDraft.status, 200);
  const publicDetail = await fetch(`${origin}/api/sermons/${draft.slug}`);
  const detail = await publicDetail.json();
  assert.equal(publicDetail.status, 200);
  assert.deepEqual(detail.item.body, draft.body);
  assert.ok(Object.hasOwn(detail, 'related'));
  assert.ok(Object.hasOwn(detail, 'prev'));
  assert.ok(Object.hasOwn(detail, 'next'));

  const invalidLink = {
    ...draft,
    slug: 'invalid-link-draft',
    body: [{
      type: 'richText',
      body: [{ type: 'paragraph', children: [{ text: 'unsafe', href: '//evil.example' }] }],
    }],
  };
  const rejectUnsafeLink = await request('/content/sermons', {
    method: 'POST',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: invalidLink, status: 'draft' }),
  });
  assert.equal(rejectUnsafeLink.status, 400);
  assert.ok((await rejectUnsafeLink.json()).fields.body);

  const updateImported = await request('/content/sermons/hope-for-the-journey', {
    method: 'PUT',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: { ...require('../data/sermons.json')[0], title: 'Admin edit survives import' },
      status: 'published',
    }),
  });
  assert.equal(updateImported.status, 200);
  const { importLegacyContent } = require('../scripts/importContent');
  assert.equal(importLegacyContent(database), 0);
  const editedImported = await request('/content/sermons/hope-for-the-journey', { headers: { Cookie: cookie } });
  assert.equal((await editedImported.json()).item.title, 'Admin edit survives import');

  const deleteImported = await request('/content/sermons/hope-for-the-journey', {
    method: 'DELETE',
    headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(deleteImported.status, 204);
  assert.equal(importLegacyContent(database), 0);
  assert.equal((await request('/content/sermons/hope-for-the-journey', { headers: { Cookie: cookie } })).status, 404);
  assert.equal((await fetch(`${origin}/api/sermons/hope-for-the-journey`)).status, 404);

  const logout = await request('/auth/logout', {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie },
  });
  assert.equal(logout.status, 204);
  const afterLogout = await request('/auth/session', { headers: { Cookie: cookie } });
  assert.equal(afterLogout.status, 401);

  await stopServerProcess(server);
  server = null;
  database.close();
  database = null;
});

test('production admin session cookies are Secure', () => {
  assert.match(sessionCookie('a'.repeat(43), true), /; Secure$/);
});
