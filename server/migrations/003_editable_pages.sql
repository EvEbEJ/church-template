CREATE TABLE editable_pages (
  slug TEXT PRIMARY KEY CHECK (slug GLOB '[a-z0-9]*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  published_json TEXT NOT NULL CHECK (json_valid(published_json) AND json_type(published_json) = 'object'),
  draft_json TEXT CHECK (
    draft_json IS NULL OR (json_valid(draft_json) AND json_type(draft_json) = 'object')
  ),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
