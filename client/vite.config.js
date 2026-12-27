import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:4000';

function protectAdminRoutes() {
  return {
    name: 'protect-admin-routes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const requestUrl = new URL(req.url, 'http://localhost');
        const pathname = requestUrl.pathname.replace(/\/+$/, '').toLowerCase() || '/';
        if (pathname !== '/admin' && !pathname.startsWith('/admin/')) {
          return next();
        }

        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        res.setHeader('Cache-Control', 'no-store');
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.statusCode = 405;
          return res.end('Method not allowed');
        }

        try {
          const response = await fetch(`${apiTarget}/api/admin/auth/session`, {
            headers: { cookie: req.headers.cookie || '' },
          });
          const isLoginPage = pathname === '/admin/login';
          if (response.ok) {
            if (isLoginPage) {
              res.statusCode = 302;
              res.setHeader('Location', '/admin');
              return res.end();
            }
            return next();
          }
          if (response.status === 401) {
            if (isLoginPage) return next();
            res.statusCode = 302;
            res.setHeader('Location', '/admin/login');
            return res.end();
          }
          res.statusCode = 503;
          return res.end('Admin authentication is unavailable.');
        } catch (error) {
          console.error('Admin route authorization failed:', error.message);
          res.statusCode = 503;
          return res.end('Admin authentication is unavailable.');
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), protectAdminRoutes()],
  server: {
    proxy: {
      '/api': { target: apiTarget, changeOrigin: false },
    },
  },
});
