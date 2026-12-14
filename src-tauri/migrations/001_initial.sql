CREATE TABLE workspaces (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),
 description TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '#7770db', icon TEXT NOT NULL DEFAULT 'folder',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), archived_at TEXT
);
CREATE TABLE projects (
 id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120), prefix TEXT NOT NULL CHECK(length(prefix) BETWEEN 2 AND 12 AND prefix NOT GLOB '*[^A-Z0-9]*'),
 description TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'folder', color TEXT NOT NULL DEFAULT '#7770db',
 status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','active','paused','completed','archived')),
 priority TEXT NOT NULL DEFAULT 'none' CHECK(priority IN ('none','low','medium','high','urgent')),
 version TEXT, start_date TEXT, target_date TEXT, repository_url TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), archived_at TEXT,
 UNIQUE(workspace_id,prefix), UNIQUE(id,workspace_id)
);
CREATE TABLE project_sequences (project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE CASCADE, next_number INTEGER NOT NULL DEFAULT 1 CHECK(next_number > 0));
CREATE TABLE tasks (
 id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 number INTEGER NOT NULL CHECK(number > 0), title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 240), description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'backlog' CHECK(status IN ('backlog','pending','in_progress','review','testing','completed','cancelled')),
 priority TEXT NOT NULL DEFAULT 'none' CHECK(priority IN ('none','low','medium','high','urgent')),
 kind TEXT NOT NULL DEFAULT 'feature' CHECK(kind IN ('feature','bug','improvement','refactor','documentation','test','security','maintenance')),
 estimate INTEGER CHECK(estimate >= 0), due_date TEXT, position INTEGER NOT NULL DEFAULT 0 CHECK(position >= 0), external_id TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), completed_at TEXT, archived_at TEXT,
 UNIQUE(project_id,number), UNIQUE(id,project_id)
);
CREATE TABLE labels (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL COLLATE NOCASE CHECK(length(trim(name)) BETWEEN 1 AND 80), color TEXT NOT NULL DEFAULT '#7770db', UNIQUE(project_id,name), UNIQUE(id,project_id));
CREATE TABLE task_labels (task_id TEXT NOT NULL, label_id TEXT NOT NULL, project_id TEXT NOT NULL,
 PRIMARY KEY(task_id,label_id), FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id) ON DELETE CASCADE,
 FOREIGN KEY(label_id,project_id) REFERENCES labels(id,project_id) ON DELETE CASCADE);
CREATE TABLE activity_logs (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE app_settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE INDEX projects_workspace_status ON projects(workspace_id,status);
CREATE INDEX tasks_board ON tasks(project_id,status,position);
CREATE INDEX tasks_due ON tasks(project_id,due_date);
CREATE INDEX task_labels_label ON task_labels(label_id);
CREATE INDEX activity_workspace_date ON activity_logs(workspace_id,created_at);
CREATE TRIGGER workspace_updated AFTER UPDATE OF name,description,color,icon,archived_at ON workspaces BEGIN
 UPDATE workspaces SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id; END;
CREATE TRIGGER project_updated AFTER UPDATE OF name,prefix,description,icon,color,status,priority,version,start_date,target_date,repository_url,archived_at ON projects BEGIN
 UPDATE projects SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=NEW.id; END;
CREATE TRIGGER task_updated AFTER UPDATE OF title,description,status,priority,kind,estimate,due_date,position,external_id,archived_at ON tasks BEGIN
 UPDATE tasks SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'), completed_at=CASE WHEN NEW.status='completed' THEN coalesce(OLD.completed_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ELSE NULL END WHERE id=NEW.id; END;
