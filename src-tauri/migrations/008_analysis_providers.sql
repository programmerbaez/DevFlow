CREATE TABLE analysis_project_providers (
  project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL CHECK(provider_id IN ('local_static','gitdiagram','deepwiki'))
);
CREATE TABLE analysis_external_results (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL CHECK(provider_id IN ('gitdiagram','deepwiki')),
  revision TEXT,
  fetched_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  format_version INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL,
  limitations TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(length(payload) <= 1048576),
  PRIMARY KEY(project_id, provider_id)
);
