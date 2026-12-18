CREATE TABLE wiki_run_state (
  project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'idle' CHECK(status IN ('idle','analyzing','complete','partial','failed','cancelled')),
  files_processed INTEGER NOT NULL DEFAULT 0 CHECK(files_processed >= 0),
  files_total INTEGER CHECK(files_total IS NULL OR files_total >= 0),
  error TEXT,
  started_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
