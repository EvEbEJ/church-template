import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import './admin.css';

async function getSession(signal) {
  const response = await fetch('/api/admin/auth/session', { signal });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not verify your session. Please try again.');
  const result = await response.json();
  return result.user;
}

function useNoIndexTitle(title) {
  useEffect(() => {
    const previousTitle = document.title;
    const existingMeta = document.querySelector('meta[name="robots"]');
    const robotsMeta = existingMeta || document.createElement('meta');
    if (!existingMeta) {
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';
    document.title = title;
    return () => {
      document.title = previousTitle;
      if (!existingMeta) robotsMeta.remove();
    };
  }, [title]);
}

export function AdminGate({ children }) {
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState('');

  useNoIndexTitle('Admin | Trinity Chapel');
  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal)
      .then((user) => setStatus(user ? 'authenticated' : 'unauthenticated'))
      .catch((sessionError) => {
        if (sessionError.name !== 'AbortError') {
          setError(sessionError.message);
          setStatus('error');
        }
      });
    return () => controller.abort();
  }, []);

  if (status === 'unauthenticated') return <Navigate replace to="/admin/login" />;
  if (status === 'error') {
    return (
      <main className="admin-message" role="alert">
        <h1>Admin access unavailable</h1>
        <p>{error}</p>
        <button className="admin-button admin-button--secondary" onClick={() => window.location.reload()} type="button">
          Try again
        </button>
      </main>
    );
  }
  if (status !== 'authenticated') {
    return <main className="admin-message" aria-live="polite">Checking your admin session…</main>;
  }
  return children;
}

export function AdminLogin() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('checking');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useNoIndexTitle('Admin sign in | Trinity Chapel');
  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal)
      .then((user) => setStatus(user ? 'authenticated' : 'ready'))
      .catch((sessionError) => {
        if (sessionError.name !== 'AbortError') {
          setError(sessionError.message);
          setStatus('error');
        }
      });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Sign-in failed. Please try again.');
      setPassword('');
      navigate('/admin', { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (status === 'authenticated') return <Navigate replace to="/admin" />;

  return (
    <main className="admin-login">
      <section aria-labelledby="admin-login-heading" className="admin-login__card">
        <div className="admin-brand-mark" aria-hidden="true">TC</div>
        <p className="admin-eyebrow">Trinity Chapel</p>
        <h1 id="admin-login-heading">Admin sign in</h1>
        <p className="admin-login__intro">Sign in to manage church website content.</p>
        {status === 'checking' && <p aria-live="polite">Checking your session…</p>}
        {status === 'error' && <p className="admin-alert" role="alert">{error}</p>}
        {status === 'ready' && (
          <form className="admin-form" onSubmit={handleSubmit}>
            <label htmlFor="admin-username">Username</label>
            <input
              autoComplete="username"
              autoFocus
              id="admin-username"
              name="username"
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
            />
            <label htmlFor="admin-password">Password</label>
            <input
              autoComplete="current-password"
              id="admin-password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            {error && <p className="admin-alert" role="alert">{error}</p>}
            <button className="admin-button" disabled={submitting} type="submit">
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

export default function AdminLayout() {
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useNoIndexTitle('Admin dashboard | Trinity Chapel');
  async function logout() {
    setLogoutError('');
    setLoggingOut(true);
    try {
      const response = await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Could not sign out. Please try again.');
      }
      navigate('/admin/login', { replace: true });
    } catch (requestError) {
      setLogoutError(requestError instanceof Error ? requestError.message : 'Could not sign out.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-sidebar__brand" href="/admin" aria-label="Trinity Chapel admin home">
          <span className="admin-brand-mark" aria-hidden="true">TC</span>
          <span><strong>Trinity Chapel</strong><small>Website admin</small></span>
        </a>
        <nav aria-label="Admin navigation" className="admin-nav">
          <span className="admin-nav__section">Workspace</span>
          <Link
            aria-current={location.pathname === '/admin' ? 'page' : undefined}
            className={`admin-nav__item ${location.pathname === '/admin' ? 'admin-nav__item--active' : ''}`}
            to="/admin"
          >
            <span aria-hidden="true">⌂</span> Overview
          </Link>
          <span className="admin-nav__section">Content</span>
          <Link
            aria-current={location.pathname.startsWith('/admin/pages') ? 'page' : undefined}
            className={`admin-nav__item ${location.pathname.startsWith('/admin/pages') ? 'admin-nav__item--active' : ''}`}
            to="/admin/pages"
          >
            <span aria-hidden="true">▤</span> Pages
          </Link>
          <Link
            aria-current={location.pathname.startsWith('/admin/sermons') ? 'page' : undefined}
            className={`admin-nav__item ${location.pathname.startsWith('/admin/sermons') ? 'admin-nav__item--active' : ''}`}
            to="/admin/sermons"
          >
            <span aria-hidden="true">▶</span> Sermons
          </Link>
          <Link
            aria-current={location.pathname.startsWith('/admin/posts') ? 'page' : undefined}
            className={`admin-nav__item ${location.pathname.startsWith('/admin/posts') ? 'admin-nav__item--active' : ''}`}
            to="/admin/posts"
          >
            <span aria-hidden="true">✎</span> Blog posts
          </Link>
        </nav>
        <div className="admin-sidebar__footer">
          <span className="admin-avatar" aria-hidden="true">TC</span>
          <span><strong>Administrator</strong><small>Content team</small></span>
          <button aria-label="Sign out" className="admin-icon-button" disabled={loggingOut} onClick={logout} type="button">
            ↗
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <span>Website administration</span>
          <button className="admin-button admin-button--secondary" disabled={loggingOut} onClick={logout} type="button">
            {loggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </header>
        {logoutError && <p className="admin-alert admin-main-alert" role="alert">{logoutError}</p>}
        <section className="admin-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
