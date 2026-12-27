CREATE TABLE content_items (
  type TEXT NOT NULL CHECK (type IN ('sermons', 'posts')),
  slug TEXT NOT NULL CHECK (slug GLOB '[a-z0-9]*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'deleted')),
  source TEXT NOT NULL CHECK (source IN ('imported', 'admin')),
  content_json TEXT NOT NULL CHECK (json_valid(content_json) AND json_type(content_json) = 'object'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (type, slug)
);

CREATE INDEX content_items_public_idx ON content_items (type, status, slug);
