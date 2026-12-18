ALTER TABLE github_repositories ADD COLUMN github_id INTEGER;
ALTER TABLE github_repositories ADD COLUMN language TEXT;
ALTER TABLE github_repositories ADD COLUMN visibility TEXT;
ALTER TABLE github_repositories ADD COLUMN license TEXT;
ALTER TABLE github_repositories ADD COLUMN created_at TEXT;
ALTER TABLE github_repositories ADD COLUMN remote_updated_at TEXT;
CREATE UNIQUE INDEX github_repositories_github_id ON github_repositories(github_id) WHERE github_id IS NOT NULL;
