CREATE TABLE wiki_sources (
  project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL CHECK(source_kind IN ('local','github')),
  local_path TEXT
);
CREATE TABLE wiki_generations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  active INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)),
  payload TEXT NOT NULL
);
CREATE UNIQUE INDEX wiki_one_active_generation ON wiki_generations(project_id) WHERE active=1;
