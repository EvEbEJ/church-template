import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

const sharedFields = [
  { name: 'title', label: 'Title', required: true },
  { name: 'date', label: 'Date (YYYY-MM-DD)', required: true, type: 'date' },
  { name: 'summary', label: 'Summary', required: true, multiline: true },
  { name: 'image', label: 'Image path', required: true },
  { name: 'imageAlt', label: 'Image description', required: true },
  { name: 'category', label: 'Category', required: true },
  { name: 'tags', label: 'Tags (comma-separated)' },
];
const fieldsByType = {
  sermons: [
    ...sharedFields,
    { name: 'speaker', label: 'Speaker', required: true },
    { name: 'series', label: 'Series' },
    { name: 'scripture', label: 'Scripture', required: true },
    { name: 'mediaType', label: 'Media type', required: true, options: ['video', 'audio', 'both'] },
    { name: 'mediaUrl', label: 'Media page URL' },
    { name: 'videoUrl', label: 'Video URL' },
    { name: 'audioUrl', label: 'Audio URL' },
    { name: 'notesUrl', label: 'Notes URL' },
    { name: 'discussionQuestions', label: 'Discussion questions (one per line)', multiline: true },
    { name: 'transcript', label: 'Transcript', multiline: true },
  ],
  posts: [
    ...sharedFields,
    { name: 'author', label: 'Author', required: true },
    { name: 'readingTime', label: 'Reading time (minutes)', required: true, type: 'number' },
    { name: 'authorBio', label: 'Author bio', multiline: true },
    { name: 'authorPhoto', label: 'Author photo path' },
  ],
};

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function makeInitialContent(type) {
  return {
    slug: '',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    summary: '',
    image: '',
    imageAlt: '',
    category: '',
    tags: '',
    ...(type === 'sermons'
      ? { speaker: '', scripture: '', mediaType: 'video', mediaUrl: '', discussionQuestions: '' }
      : { author: '', readingTime: 4 }),
    body: [],
  };
}

function contentForForm(type, item) {
  const content = { ...makeInitialContent(type), ...item };
  delete content.status;
  delete content.source;
  return {
    ...content,
    tags: Array.isArray(content.tags) ? content.tags.join(', ') : '',
    discussionQuestions: Array.isArray(content.discussionQuestions)
      ? content.discussionQuestions.join('\n')
      : '',
  };
}

function contentForSave(type, fields, slug) {
  const content = { ...fields, slug };
  content.tags = fields.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  if (type === 'sermons') {
    content.discussionQuestions = fields.discussionQuestions
      .split('\n').map((question) => question.trim()).filter(Boolean);
  } else {
    content.readingTime = Number(fields.readingTime);
  }
  return content;
}

export function AdminHome() {
  return (
    <div>
      <p className="admin-eyebrow">Workspace</p>
      <h1 id="admin-page-heading">Welcome to your admin area</h1>
      <p className="admin-content__intro">Manage sermons and blog posts. Page editing is not available.</p>
      <div className="admin-card-grid" aria-label="Content areas">
        <article className="admin-card">
          <span className="admin-card__icon" aria-hidden="true">▤</span>
          <h2>Pages</h2>
          <p>Edit text and preview page drafts without changing layout or styling.</p>
          <Link className="admin-button admin-button--secondary" to="/admin/pages">Manage pages</Link>
        </article>
        <article className="admin-card">
          <span className="admin-card__icon" aria-hidden="true">▶</span>
          <h2>Sermons</h2>
          <p>Create, update, draft, and publish sermons.</p>
          <Link className="admin-button admin-button--secondary" to="/admin/sermons">Manage sermons</Link>
        </article>
        <article className="admin-card">
          <span className="admin-card__icon" aria-hidden="true">✎</span>
          <h2>Blog posts</h2>
          <p>Create, update, draft, and publish posts.</p>
          <Link className="admin-button admin-button--secondary" to="/admin/posts">Manage blog posts</Link>
        </article>
      </div>
    </div>
  );
}

export function AdminContentList({ type }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const label = type === 'sermons' ? 'Sermons' : 'Blog posts';

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/content/${type}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load content.');
        setItems(result.items);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type]);

  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Content</p>
          <h1 id="admin-page-heading">{label}</h1>
          <p className="admin-content__intro">{items.length} item{items.length === 1 ? '' : 's'}</p>
        </div>
        <Link className="admin-button" to={`/admin/${type}/new`}>Create {type === 'sermons' ? 'sermon' : 'post'}</Link>
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {loading && <p aria-live="polite">Loading content…</p>}
      {!loading && !error && (items.length ? (
        <div className="admin-content-list">
          {items.map((item) => (
            <Link className="admin-content-row" key={item.slug} to={`/admin/${type}/${item.slug}`}>
              <span><strong>{item.title}</strong><small>{item.date} · {item.slug}</small></span>
              <span className={`admin-status admin-status--${item.status}`}>{item.status}</span>
            </Link>
          ))}
        </div>
      ) : <p>No content yet. Create your first item.</p>)}
    </div>
  );
}

function safeLink(href) {
  if (
    typeof href !== 'string' || !href || href.trim() !== href
    || /[\\\u0000-\u001f\u007f]/.test(href)
  ) return false;
  if (href.startsWith('/')) return !href.startsWith('//');
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function renderInlineNode(node, index) {
  let content = node.text;
  if (node.bold) content = <strong>{content}</strong>;
  if (node.italic) content = <em>{content}</em>;
  if (safeLink(node.href)) content = <a href={node.href}>{content}</a>;
  return <span key={index}>{content}</span>;
}

function inlineNodes(paragraph) {
  if (typeof paragraph === 'string') return [{ text: paragraph }];
  return Array.isArray(paragraph?.children) ? paragraph.children : [];
}

function collectEditorNodes(root) {
  const nodes = [];
  function visit(node, marks = {}) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.nodeValue) nodes.push({ text: node.nodeValue, ...marks });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node;
    const next = { ...marks };
    if (element.tagName === 'B' || element.tagName === 'STRONG') next.bold = true;
    if (element.tagName === 'I' || element.tagName === 'EM') next.italic = true;
    if (element.tagName === 'A') {
      const href = element.getAttribute('href');
      if (safeLink(href)) next.href = href;
    }
    for (const child of element.childNodes) visit(child, next);
  }
  for (const child of root.childNodes) visit(child);
  return nodes;
}

function RichParagraphEditor({ paragraph, onChange, onRemove }) {
  const editor = useRef(null);
  const selection = useRef(null);
  const [href, setHref] = useState('');
  const [linkError, setLinkError] = useState('');
  function rememberSelection() {
    const current = window.getSelection();
    if (current?.rangeCount && editor.current?.contains(current.anchorNode)) {
      selection.current = current.getRangeAt(0).cloneRange();
    }
  }
  function applyLink() {
    if (!safeLink(href)) {
      setLinkError('Enter an HTTPS URL or a safe same-site path.');
      return;
    }
    editor.current?.focus();
    const current = window.getSelection();
    if (selection.current && current) {
      current.removeAllRanges();
      current.addRange(selection.current);
    }
    document.execCommand('createLink', false, href);
    onChange({ type: 'paragraph', children: collectEditorNodes(editor.current) });
    setHref('');
    setLinkError('');
  }

  return (
    <div className="admin-paragraph-editor">
      <div className="admin-editor-toolbar" aria-label="Paragraph formatting">
        <button aria-label="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => document.execCommand('bold')} type="button"><strong>B</strong></button>
        <button aria-label="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => document.execCommand('italic')} type="button"><em>I</em></button>
        <input
          aria-label="Link URL"
          onChange={(event) => {
            setHref(event.target.value);
            setLinkError('');
          }}
          onMouseDown={rememberSelection}
          placeholder="https://… or /path"
          value={href}
        />
        <button onMouseDown={(event) => event.preventDefault()} onClick={applyLink} type="button">Add link</button>
        <button className="admin-danger-button" onClick={onRemove} type="button">Remove paragraph</button>
      </div>
      {linkError && <p className="admin-field-error" role="alert">{linkError}</p>}
      <div
        aria-label="Rich text paragraph"
        className="admin-editable-paragraph"
        contentEditable
        onInput={() => onChange({ type: 'paragraph', children: collectEditorNodes(editor.current) })}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'u') event.preventDefault();
        }}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onPaste={(event) => {
          event.preventDefault();
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        }}
        ref={editor}
        suppressContentEditableWarning
      >
        {inlineNodes(paragraph).map(renderInlineNode)}
      </div>
    </div>
  );
}

function defaultBlock(type) {
  if (type === 'richText') return { type, heading: '', body: [''] };
  if (type === 'quote') return { type, text: '' };
  if (type === 'callout') return { type, title: '', text: '' };
  if (type === 'steps') return { type, steps: [] };
  if (type === 'accordion') return { type, items: [] };
  if (type === 'cardGrid') return { type, cards: [] };
  if (type === 'imageText') return { type, heading: '', body: [''], image: '', imageAlt: '', imagePosition: 'left' };
  return { type, heading: '', text: '' };
}

function BodyBlocksEditor({ body, onChange, error, onValidationError }) {
  const [blockType, setBlockType] = useState('richText');
  const [rawBlocks, setRawBlocks] = useState({});
  const [parseError, setParseError] = useState('');
  function reportError(message) {
    setParseError(message);
    onValidationError(message);
  }
  function updateBlock(index, next) {
    onChange(body.map((block, blockIndex) => (blockIndex === index ? next : block)));
  }
  function updateParagraph(blockIndex, paragraphIndex, paragraph) {
    const block = body[blockIndex];
    const paragraphs = block.body.map((item, index) => (index === paragraphIndex ? paragraph : item));
    updateBlock(blockIndex, { ...block, body: paragraphs });
  }
  function removeParagraph(blockIndex, paragraphIndex) {
    const block = body[blockIndex];
    updateBlock(blockIndex, { ...block, body: block.body.filter((_, index) => index !== paragraphIndex) });
  }
  return (
    <fieldset className="admin-body-editor">
      <legend>Body blocks</legend>
      {error && <p className="admin-field-error">{error}</p>}
      {body.map((block, index) => (
        <section className="admin-body-block" key={`${index}-${block.type}`}>
          <div className="admin-body-block__heading">
            <strong>{block.type}</strong>
            <button
              className="admin-danger-button"
              onClick={() => {
                onChange(body.filter((_, i) => i !== index));
                setRawBlocks({});
                reportError('');
              }}
              type="button"
            >
              Remove block
            </button>
          </div>
          {(block.type === 'richText' || block.type === 'imageText') ? (
            <>
              {block.type === 'richText' ? (
                <label className="admin-field">
                  <span>Section heading</span>
                  <input
                    onChange={(event) => updateBlock(index, { ...block, heading: event.target.value })}
                    value={block.heading || ''}
                  />
                </label>
              ) : null}
              {block.type === 'imageText' ? (
                <label className="admin-field">
                  <span>Image text block (JSON)</span>
                  <textarea
                    onChange={(event) => setRawBlocks({ ...rawBlocks, [index]: event.target.value })}
                    onBlur={() => {
                      try {
                        const parsed = JSON.parse(rawBlocks[index]);
                        if (!parsed || parsed.type !== 'imageText' || Array.isArray(parsed)) throw new Error();
                        updateBlock(index, parsed);
                        reportError('');
                      } catch {
                        reportError(`Body block ${index + 1} must be valid JSON.`);
                      }
                    }}
                    rows={8}
                    value={rawBlocks[index] ?? JSON.stringify(block, null, 2)}
                  />
                </label>
              ) : (
                <>
                  <div className="admin-rich-paragraphs">
                    {block.body.map((paragraph, paragraphIndex) => (
                      <RichParagraphEditor
                        key={paragraphIndex}
                        onChange={(next) => updateParagraph(index, paragraphIndex, next)}
                        onRemove={() => removeParagraph(index, paragraphIndex)}
                        paragraph={paragraph}
                      />
                    ))}
                  </div>
                  <button
                    className="admin-button admin-button--secondary"
                    onClick={() => updateBlock(index, { ...block, body: [...block.body, ''] })}
                    type="button"
                  >
                    Add paragraph
                  </button>
                </>
              )}
            </>
          ) : (
            <label className="admin-field">
              <span>Block data (JSON)</span>
              <textarea
                onChange={(event) => setRawBlocks({ ...rawBlocks, [index]: event.target.value })}
                onBlur={() => {
                  try {
                    const parsed = JSON.parse(rawBlocks[index]);
                    if (!parsed || parsed.type !== block.type || Array.isArray(parsed)) throw new Error();
                    updateBlock(index, parsed);
                    reportError('');
                  } catch {
                    reportError(`Body block ${index + 1} must be valid JSON of type "${block.type}".`);
                  }
                }}
                rows={6}
                value={rawBlocks[index] ?? JSON.stringify(block, null, 2)}
              />
            </label>
          )}
        </section>
      ))}
      {parseError && <p className="admin-field-error" role="alert">{parseError}</p>}
      <div className="admin-add-block">
        <select aria-label="Block type" onChange={(event) => setBlockType(event.target.value)} value={blockType}>
          {['richText', 'imageText', 'cardGrid', 'accordion', 'callout', 'steps', 'quote', 'cta'].map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        <button className="admin-button admin-button--secondary" onClick={() => onChange([...body, defaultBlock(blockType)])} type="button">
          Add body block
        </button>
      </div>
    </fieldset>
  );
}

export default function AdminContentEditor({ type, isNewRoute = false }) {
  const { slug } = useParams();
  const isNew = isNewRoute || slug === 'new';
  const navigate = useNavigate();
  const [fields, setFields] = useState(() => makeInitialContent(type));
  const [body, setBody] = useState([]);
  const [status, setStatus] = useState('draft');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [bodyEditorError, setBodyEditorError] = useState('');
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setError('');
    setFieldErrors({});
    setBodyEditorError('');
    setLoading(!isNew);
    if (isNew) {
      setFields(makeInitialContent(type));
      setBody([]);
      setStatus('draft');
      setBodyEditorError('');
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    fetch(`/api/admin/content/${type}/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load this item.');
        setFields(contentForForm(type, result.item));
        setBody(result.item.body || []);
        setStatus(result.item.status);
        setBodyEditorError('');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [isNew, slug, type]);

  async function save(nextStatus) {
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const content = contentForSave(type, fields, isNew ? fields.slug || slugify(fields.title) : slug);
      content.body = body;
      const response = await fetch(
        isNew ? `/api/admin/content/${type}` : `/api/admin/content/${type}/${encodeURIComponent(slug)}`,
        {
          method: isNew ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, status: nextStatus }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setFieldErrors(result.fields || {});
        throw new Error(result.error || 'Could not save this item.');
      }
      navigate(`/admin/${type}/${result.item.slug}`, { replace: true });
      setStatus(nextStatus);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeItem() {
    if (!window.confirm(`Delete "${fields.title}"? This cannot be undone.`)) return;
    setError('');
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/content/${type}/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Could not delete this item.');
      }
      navigate(`/admin/${type}`, { replace: true });
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <p aria-live="polite">Loading content…</p>;
  const label = type === 'sermons' ? 'sermon' : 'blog post';
  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow"><Link to={`/admin/${type}`}>Content</Link></p>
          <h1 id="admin-page-heading">{isNew ? `Create ${label}` : `Edit ${label}`}</h1>
        </div>
        {!isNew && <span className={`admin-status admin-status--${status}`}>{status}</span>}
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <form className="admin-content-form" onSubmit={(event) => event.preventDefault()}>
        {fieldsByType[type].map((field) => (
          <label className="admin-field" key={field.name}>
            <span>{field.label}{field.required ? ' *' : ''}</span>
            {field.options ? (
              <select
                onChange={(event) => setFields({ ...fields, [field.name]: event.target.value })}
                required={field.required}
                value={fields[field.name] || ''}
              >
                {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : field.multiline ? (
              <textarea
                onChange={(event) => setFields({ ...fields, [field.name]: event.target.value })}
                required={field.required}
                rows={field.name === 'summary' ? 3 : 5}
                value={field.name === 'tags' ? fields.tags : fields[field.name] ?? ''}
              />
            ) : (
              <input
                onChange={(event) => setFields({ ...fields, [field.name]: event.target.value })}
                required={field.required}
                type={field.type || 'text'}
                value={fields[field.name] ?? ''}
              />
            )}
            {fieldErrors[field.name] && <small className="admin-field-error">{fieldErrors[field.name]}</small>}
          </label>
        ))}
        {isNew && (
          <label className="admin-field">
            <span>URL slug <small>Created once and stable after saving</small></span>
            <input
              onChange={(event) => setFields({ ...fields, slug: event.target.value })}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              required
              value={fields.slug || slugify(fields.title)}
            />
          </label>
        )}
        <BodyBlocksEditor
          body={body}
          error={fieldErrors.body}
          key={`${type}-${slug}`}
          onChange={setBody}
          onValidationError={setBodyEditorError}
        />
        <div className="admin-form-actions">
          <button className="admin-button" disabled={saving || deleting || Boolean(bodyEditorError)} onClick={() => save('draft')} type="button">
            {saving ? 'Saving…' : 'Save draft'}
          </button>
          <button className="admin-button admin-button--publish" disabled={saving || deleting || Boolean(bodyEditorError)} onClick={() => save('published')} type="button">
            {saving ? 'Saving…' : 'Publish'}
          </button>
          {!isNew && (
            <button className="admin-danger-button" disabled={saving || deleting} onClick={removeItem} type="button">
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
