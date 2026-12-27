require('dotenv').config();
const cors = require('cors');
const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { openDatabase } = require('./db');
const { runMigrations } = require('./scripts/migrate');
const { createAdminRouter } = require('./routes/admin');
const { findAdminSession, setNoIndexHeaders } = require('./utils/adminAuth');
const infoRoutes = require('./routes/info');
const givingRoutes = require('./routes/giving');
const { createPagesRouter } = require('./routes/pages');
const { createListingRouter } = require('./routes/listings');
const { importLegacyContent } = require('./scripts/importContent');
const { importLegacyPages } = require('./scripts/importPages');
const ministriesRoutes = require('./routes/ministries');
const contactRoutes = require('./routes/contact');
const prayerRoutes = require('./routes/prayer');

const app = express();
const port = process.env.PORT || 4000;
const clientBuildDirectory = path.join(__dirname, '../client/dist');
const database = openDatabase();
const adminRouter = createAdminRouter(database);

app.use(cors());
app.use('/api/admin', adminRouter);
app.use('/api/info', infoRoutes);
app.use('/api/giving', givingRoutes);
app.use('/api/pages', createPagesRouter(database));
app.use('/api/ministries', ministriesRoutes);
app.use('/api/contact', express.json({ limit: '20kb' }), contactRoutes);
app.use('/api/prayer', express.json({ limit: '20kb' }), prayerRoutes);
app.use('/api', createListingRouter(database));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

if (process.env.NODE_ENV === 'production') {
  app.use('/admin', async (req, res, next) => {
    setNoIndexHeaders(req, res);
    const isLoginPage = req.path.replace(/\/+$/, '') === '/login';
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (!isLoginPage) {
        try {
          const admin = findAdminSession(req, database);
          if (!admin) return res.redirect(302, '/admin/login');
        } catch (error) {
          return next(error);
        }
      }
      return res.status(405).type('text/plain').send('Method not allowed');
    }

    try {
      const admin = findAdminSession(req, database);
      if (isLoginPage && admin) return res.redirect(302, '/admin');
      if (!isLoginPage && !admin) return res.redirect(302, '/admin/login');
      const html = await fs.readFile(path.join(clientBuildDirectory, 'index.html'), 'utf8');
      return res.type('html').send(
        html.replace('</head>', '<meta name="robots" content="noindex, nofollow" />\n</head>'),
      );
    } catch (error) {
      return next(error);
    }
  });
  app.use(express.static(clientBuildDirectory));
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) {
      return res.status(404).type('text/plain').send('Not found');
    }
    return res.sendFile(path.join(clientBuildDirectory, 'index.html'), (error) => {
      if (error) next(error);
    });
  });
}

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500;
  const message = error.type === 'entity.too.large'
    ? 'The request body is too large.'
    : error instanceof SyntaxError && Object.prototype.hasOwnProperty.call(error, 'body')
      ? 'Please submit valid JSON.'
      : status < 500
        ? 'The request could not be completed.'
        : 'An unexpected server error occurred.';
  console.error('Request failed');
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return res.status(status).json({ error: message });
  }
  return res.status(status).type('text/plain').send(message);
});

try {
  runMigrations(database);
  importLegacyContent(database);
  importLegacyPages(database);
  app.listen(port, () => {
    console.log(`Trinity Chapel API listening on port ${port}`);
  });
} catch (error) {
  console.error('Could not start the server:', error.message);
  database.close();
  process.exitCode = 1;
}
