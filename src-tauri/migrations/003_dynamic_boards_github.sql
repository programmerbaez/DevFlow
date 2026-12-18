ALTER TABLE projects ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1));
ALTER TABLE projects ADD COLUMN selected_branch TEXT;

DROP TRIGGER IF EXISTS project_updated;
CREATE TRIGGER project_updated AFTER UPDATE OF name,prefix,description,icon,color,status,priority,version,start_date,target_date,repository_url,archived_at,favorite,selected_branch ON projects BEGIN
 UPDATE projects SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id;
END;

CREATE TABLE project_columns (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),
 description TEXT NOT NULL DEFAULT '',
 color TEXT NOT NULL DEFAULT '#635bff',
 position INTEGER NOT NULL DEFAULT 0 CHECK(position >= 0),
 category TEXT NOT NULL DEFAULT 'custom' CHECK(category IN ('pending','active','completed','cancelled','custom')),
 collapsed INTEGER NOT NULL DEFAULT 0 CHECK(collapsed IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 archived_at TEXT,
 UNIQUE(id,project_id)
);

CREATE INDEX project_columns_order ON project_columns(project_id,position);

CREATE TRIGGER project_columns_updated AFTER UPDATE OF name,description,color,position,category,collapsed,archived_at ON project_columns BEGIN
 UPDATE project_columns SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id;
END;

ALTER TABLE tasks ADD COLUMN column_id TEXT REFERENCES project_columns(id) ON DELETE SET NULL;
CREATE INDEX tasks_column ON tasks(project_id,column_id,position);

CREATE TRIGGER task_column_scope_insert BEFORE INSERT ON tasks WHEN NEW.column_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM project_columns WHERE id=NEW.column_id AND project_id=NEW.project_id) BEGIN
 SELECT RAISE(ABORT,'cross column scope');
END;

CREATE TRIGGER task_column_scope_update BEFORE UPDATE OF column_id,project_id ON tasks WHEN NEW.column_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM project_columns WHERE id=NEW.column_id AND project_id=NEW.project_id) BEGIN
 SELECT RAISE(ABORT,'cross column scope');
END;

CREATE TRIGGER task_column_updated AFTER UPDATE OF column_id ON tasks BEGIN
 UPDATE tasks SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id;
END;

-- Backfill standard columns for existing projects so existing tasks keep their workflow column.
INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'Backlog', '#64748b', 0, 'pending'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'Pendiente', '#3b82f6', 1, 'pending'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=1);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'En desarrollo', '#6366f1', 2, 'active'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=2);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'En revisión', '#d97706', 3, 'active'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=3);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'En pruebas', '#0d9488', 4, 'active'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=4);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'Completado', '#16a34a', 5, 'completed'
FROM projects WHERE NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=5);

INSERT INTO project_columns(id,project_id,name,color,position,category)
SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-a'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))), id, 'Cancelado', '#6b7280', 6, 'cancelled'
FROM projects WHERE EXISTS(SELECT 1 FROM tasks t WHERE t.project_id=projects.id AND t.status='cancelled')
  AND NOT EXISTS(SELECT 1 FROM project_columns c WHERE c.project_id=projects.id AND c.position=6);

UPDATE tasks
SET column_id = (
 SELECT c.id FROM project_columns c
 WHERE c.project_id = tasks.project_id
   AND c.position = CASE tasks.status
     WHEN 'backlog' THEN 0
     WHEN 'pending' THEN 1
     WHEN 'in_progress' THEN 2
     WHEN 'review' THEN 3
     WHEN 'testing' THEN 4
     WHEN 'completed' THEN 5
     WHEN 'cancelled' THEN 6
     ELSE 0
   END
 LIMIT 1
)
WHERE column_id IS NULL;

CREATE TABLE task_checklist_items (
 id TEXT PRIMARY KEY NOT NULL,
 task_id TEXT NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 240),
 completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)),
 position INTEGER NOT NULL DEFAULT 0 CHECK(position >= 0),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id) ON DELETE CASCADE
);

CREATE INDEX task_checklist_order ON task_checklist_items(task_id,position);

CREATE TRIGGER task_checklist_updated AFTER UPDATE OF title,completed,position ON task_checklist_items BEGIN
 UPDATE task_checklist_items SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id;
END;

CREATE TABLE task_activity (
 id TEXT PRIMARY KEY NOT NULL,
 task_id TEXT NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 event_type TEXT NOT NULL,
 summary TEXT NOT NULL,
 meta TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id) ON DELETE CASCADE
);

CREATE INDEX task_activity_task_date ON task_activity(task_id,created_at);

CREATE TABLE github_repositories (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
 owner TEXT NOT NULL,
 name TEXT NOT NULL,
 full_name TEXT NOT NULL,
 url TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1)),
 default_branch TEXT NOT NULL DEFAULT 'main',
 selected_branch TEXT NOT NULL DEFAULT 'main',
 last_synced_at TEXT,
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE github_commits (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 repo_full_name TEXT NOT NULL,
 sha TEXT NOT NULL CHECK(length(sha) BETWEEN 7 AND 64),
 short_sha TEXT NOT NULL,
 branch TEXT NOT NULL DEFAULT '',
 message TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 author_name TEXT NOT NULL DEFAULT '',
 author_email TEXT NOT NULL DEFAULT '',
 author_login TEXT NOT NULL DEFAULT '',
 author_avatar TEXT NOT NULL DEFAULT '',
 committed_at TEXT NOT NULL DEFAULT '',
 url TEXT NOT NULL DEFAULT '',
 files_json TEXT,
 additions INTEGER,
 deletions INTEGER,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(project_id,repo_full_name,sha),
 UNIQUE(id,project_id)
);

CREATE INDEX github_commits_proj_date ON github_commits(project_id,committed_at DESC);
CREATE INDEX github_commits_sha ON github_commits(project_id,sha);

CREATE TABLE task_commit_links (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 task_id TEXT NOT NULL,
 commit_id TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(task_id,commit_id),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id) ON DELETE CASCADE,
 FOREIGN KEY(commit_id,project_id) REFERENCES github_commits(id,project_id) ON DELETE CASCADE
);

CREATE INDEX task_commit_links_task ON task_commit_links(task_id);
CREATE INDEX task_commit_links_commit ON task_commit_links(commit_id);

CREATE TABLE github_sync_state (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 resource_key TEXT NOT NULL,
 etag TEXT,
 last_synced_at TEXT,
 last_status TEXT NOT NULL DEFAULT 'idle',
 last_error TEXT,
 UNIQUE(project_id,resource_key)
);

CREATE TABLE github_suggestion_dismissals (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 task_id TEXT NOT NULL,
 commit_id TEXT NOT NULL,
 PRIMARY KEY(task_id,commit_id),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id) ON DELETE CASCADE,
 FOREIGN KEY(commit_id,project_id) REFERENCES github_commits(id,project_id) ON DELETE CASCADE
);
