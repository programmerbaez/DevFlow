CREATE TABLE architecture_generations (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  revision TEXT NOT NULL,
  engine TEXT NOT NULL,
  json_payload TEXT NOT NULL,
  mermaid TEXT NOT NULL,
  PRIMARY KEY(project_id, revision, engine)
);
