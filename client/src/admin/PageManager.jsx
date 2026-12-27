import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

async function readResponse(response, fallback) {
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || fallback);
  return result;
}

export function AdminPagesList() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/pages', { signal: controller.signal })
      .then((response) => readResponse(response, 'Could not load pages.'))
      .then((result) => setItems(result.items))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Content</p>
          <h1 id="admin-page-heading">Pages</h1>
          <p className="admin-content__intro">Edit page text without changing layout or styling.</p>
        </div>
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {loading && <p aria-live="polite">Loading pages…</p>}
      {!loading && !error && (
        <div className="admin-content-list">
          {items.map((page) => (
            <Link className="admin-content-row" key={page.slug} to={`/admin/pages/${page.slug}`}>
              <span><strong>{page.title}</strong><small>/{page.slug}</small></span>
              <span className={`admin-status admin-status--${page.status}`}>{page.status}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminPageEditor() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [fields, setFields] = useState([]);
  const [status, setStatus] = useState('published');
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/admin/pages/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((response) => readResponse(response, 'Could not load this page.'))
      .then((result) => {
        setFields(result.fields);
        setStatus(result.status);
        setDirty(false);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [slug]);

  function updateField(id, value) {
    setFields((current) => current.map((field) => (field.id === id ? { ...field, value } : field)));
    setDirty(true);
    setError('');
  }

  async function saveDraft() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: Object.fromEntries(fields.map(({ id, value }) => [id, value])),
        }),
      });
      const result = await readResponse(response, 'Could not save the page draft.');
      setFields(result.fields);
      setStatus('draft');
      setDirty(false);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      await readResponse(response, 'Could not publish the page.');
      setStatus('published');
      setDirty(false);
      navigate('/admin/pages', { replace: true });
    } catch (publishError) {
      setError(publishError.message);
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return <p aria-live="polite">Loading page…</p>;
  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow"><Link to="/admin/pages">Pages</Link></p>
          <h1 id="admin-page-heading">{fields.find((field) => field.id === '["title"]')?.value || slug}</h1>
          <p className="admin-content__intro">Text only; page structure, layout, imagery, and destinations are preserved.</p>
        </div>
        <span className={`admin-status admin-status--${status}`}>{status}{dirty ? ' · unsaved changes' : ''}</span>
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <form className="admin-content-form" onSubmit={(event) => event.preventDefault()}>
        {fields.map((field) => (
          <label className="admin-field" key={field.id}>
            <span>{field.label}</span>
            <textarea
              onChange={(event) => updateField(field.id, event.target.value)}
              rows={field.value.includes('\n') || field.value.length > 120 ? 4 : 2}
              value={field.value}
            />
          </label>
        ))}
        <div className="admin-form-actions">
          <button className="admin-button" disabled={saving || publishing} onClick={saveDraft} type="button">
            {saving ? 'Saving…' : 'Save draft'}
          </button>
          <Link
            aria-disabled={status !== 'draft' || dirty}
            className={`admin-button admin-button--secondary${status !== 'draft' || dirty ? ' admin-link-disabled' : ''}`}
            onClick={(event) => {
              if (status !== 'draft' || dirty) event.preventDefault();
            }}
            to={`/admin/pages/${encodeURIComponent(slug)}/preview`}
          >
            Preview draft
          </Link>
          <button
            className="admin-button admin-button--publish"
            disabled={saving || publishing || status !== 'draft' || dirty}
            onClick={publish}
            type="button"
          >
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        </div>
        {dirty && <p className="admin-content__intro">Save the draft before previewing or publishing these changes.</p>}
      </form>
    </div>
  );
}
