"""Independent checks of the actual SQL migrations; no claim about native Rust compilation."""
import pathlib, sqlite3, tempfile, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
V1, V2 = [(ROOT / 'src-tauri/migrations' / f).read_text() for f in ('001_initial.sql','002_productivity.sql')]
V3 = (ROOT / 'src-tauri/migrations' / '003_dynamic_boards_github.sql').read_text()
V4 = (ROOT / 'src-tauri/migrations' / '004_github_repo_import.sql').read_text()

class ProductSchemaTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = pathlib.Path(self.temp.name) / 'product.sqlite3'
        self.db = sqlite3.connect(self.path)
        self.db.execute('PRAGMA foreign_keys=ON')
        self.db.execute('PRAGMA trusted_schema=OFF')
        self.db.executescript(V1)
        self.db.executescript("INSERT INTO workspaces(id,name) VALUES ('w','One'),('w2','Two'); INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('p','w','Project','DEV'),('p2','w2','Other','ALT'); INSERT INTO tasks(id,project_id,number,title) VALUES ('t','p',1,'Existing task');")
        self.db.executescript(V2)
        self.db.executescript("INSERT INTO cycles(id,project_id,name,start_date,end_date) VALUES ('c','p','Sprint','2026-01-01','2026-01-14'),('c2','p2','Other','2026-01-01','2026-01-14'); INSERT INTO milestones(id,project_id,name) VALUES ('m','p','Release'),('m2','p2','Other'); INSERT INTO members(id,workspace_id,name) VALUES ('u','w','Dev'),('u2','w2','Other'); INSERT INTO documents(id,project_id,title) VALUES ('d','p','Root'),('d2','p','Child'),('d3','p2','Other'); UPDATE documents SET parent_id='d' WHERE id='d2';")
        self.db.executescript(V3)
        self.db.executescript(V4)
        self.db.commit()
    def tearDown(self):
        self.db.close(); self.temp.cleanup()
    def test_migration_preserves_old_tasks(self):
        title, cycle_id, column_id = self.db.execute("SELECT title,cycle_id,column_id FROM tasks WHERE id='t'").fetchone()
        self.assertEqual((title, cycle_id), ('Existing task',None))
        self.assertIsNotNone(column_id)
        self.assertEqual(self.db.execute("SELECT project_id FROM project_columns WHERE id=?", (column_id,)).fetchone()[0], 'p')
    def test_columns_are_project_scoped(self):
        self.assertEqual(self.db.execute("SELECT count(*) FROM project_columns WHERE project_id='p'").fetchone()[0], 6)
        self.assertEqual(self.db.execute("SELECT count(*) FROM project_columns WHERE project_id='p2'").fetchone()[0], 6)
        self.assertFalse(set(r[0] for r in self.db.execute("SELECT id FROM project_columns WHERE project_id='p'")) &
                         set(r[0] for r in self.db.execute("SELECT id FROM project_columns WHERE project_id='p2'")))
    def test_cross_project_task_column_rejected(self):
        other_column = self.db.execute("SELECT id FROM project_columns WHERE project_id='p2' LIMIT 1").fetchone()[0]
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE tasks SET column_id=? WHERE id='t'", (other_column,))
    def test_cross_project_task_commit_association_rejected(self):
        self.db.execute("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES ('commit2','p2','owner/repo',?,'1234567','Other')", ('a'*40,))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO task_commit_links(id,project_id,task_id,commit_id) VALUES ('link','p','t','commit2')")
    def test_commit_sha_unique_per_project_and_repository(self):
        self.db.execute("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES ('commit','p','owner/repo',?,'1234567','Commit')", ('b'*40,))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES ('duplicate','p','owner/repo',?,'1234567','Duplicate')", ('b'*40,))
        self.db.execute("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES ('other-repo','p','owner/other',?,'1234567','Other repository')", ('b'*40,))
        self.db.execute("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES ('other-project','p2','owner/repo',?,'1234567','Other project')", ('b'*40,))
    def test_task_commit_many_to_many_links_and_uniqueness(self):
        self.db.executemany("INSERT INTO github_commits(id,project_id,repo_full_name,sha,short_sha,message) VALUES (?,?,?,?,?,?)", [
            ('commit1','p','owner/repo','c'*40,'ccccccc','One'),
            ('commit2','p','owner/repo','d'*40,'ddddddd','Two'),
        ])
        self.db.execute("INSERT INTO tasks(id,project_id,number,title) VALUES ('t2','p',2,'Second task')")
        self.db.executemany("INSERT INTO task_commit_links(id,project_id,task_id,commit_id) VALUES (?,?,?,?)", [
            ('l1','p','t','commit1'), ('l2','p','t','commit2'), ('l3','p','t2','commit1'),
        ])
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO task_commit_links(id,project_id,task_id,commit_id) VALUES ('duplicate','p','t','commit1')")
        self.assertEqual(self.db.execute("SELECT count(*) FROM task_commit_links").fetchone()[0], 3)
    def test_assign_valid(self):
        self.db.execute("UPDATE tasks SET cycle_id='c',milestone_id='m',assignee_id='u' WHERE id='t'")
        self.assertEqual(self.db.execute("SELECT cycle_id,milestone_id,assignee_id FROM tasks").fetchone(),('c','m','u'))
    def test_cross_cycle(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE tasks SET cycle_id='c2' WHERE id='t'")
    def test_cross_milestone(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE tasks SET milestone_id='m2' WHERE id='t'")
    def test_cross_member(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE tasks SET assignee_id='u2' WHERE id='t'")
    def test_cross_scope_insert(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO tasks(id,project_id,number,title,cycle_id) VALUES ('x','p',2,'Bad','c2')")
    def test_invalid_cycle_dates(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO cycles(id,project_id,name,start_date,end_date) VALUES ('x','p','Bad','2026-02-01','2026-01-01')")
    def test_delete_cycle_sets_null(self):
        self.db.execute("UPDATE tasks SET cycle_id='c' WHERE id='t'"); self.db.execute("DELETE FROM cycles WHERE id='c'")
        self.assertIsNone(self.db.execute("SELECT cycle_id FROM tasks WHERE id='t'").fetchone()[0])
    def test_document_cross_project(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE documents SET parent_id='d3' WHERE id='d'")
    def test_document_cycle(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE documents SET parent_id='d2' WHERE id='d'")
    def test_document_self_parent(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("UPDATE documents SET parent_id='d' WHERE id='d'")
    def test_document_cascade(self):
        self.db.execute("DELETE FROM documents WHERE id='d'")
        self.assertEqual(self.db.execute("SELECT count(*) FROM documents WHERE project_id='p'").fetchone()[0],0)
    def test_external_issue_unique(self):
        self.db.execute("UPDATE tasks SET external_id='github:owner/repo:1' WHERE id='t'")
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO tasks(id,project_id,number,title,external_id) VALUES ('x','p',2,'Duplicate','github:owner/repo:1')")
    def test_cache_scope(self):
        self.db.execute("INSERT INTO github_cache(id,project_id,kind,remote_key,title) VALUES ('g','p','issues','owner/repo:1','Issue')")
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO github_cache(id,project_id,kind,remote_key,title) VALUES ('g2','p','issues','owner/repo:1','Duplicate')")
    def test_backup_consistency(self):
        backup = pathlib.Path(self.temp.name)/'backup.sqlite3'; self.db.commit()
        self.db.execute('PRAGMA journal_mode=WAL'); self.db.execute('VACUUM INTO ?', (str(backup),))
        schema="SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name"
        with sqlite3.connect(backup) as c:
            self.assertEqual(c.execute('PRAGMA integrity_check').fetchone()[0],'ok')
            self.assertEqual(c.execute(schema).fetchall(),self.db.execute(schema).fetchall())
            self.assertEqual(c.execute('SELECT title FROM tasks').fetchone()[0],'Existing task')
    def test_workspace_cascade_new_tables(self):
        self.db.execute("DELETE FROM workspaces WHERE id='w'")
        for table in ['tasks','cycles','milestones','documents','labels','rules','github_cache']:
            self.assertEqual(self.db.execute(f"SELECT count(*) FROM {table} WHERE project_id='p'").fetchone()[0],0)
    def test_github_identity_is_unique_and_metadata_persisted(self):
        self.db.execute("INSERT INTO github_repositories(id,project_id,owner,name,full_name,url,github_id,language,visibility,license,created_at,remote_updated_at) VALUES ('r','p','owner','repo','owner/repo','https://github.com/owner/repo',42,'Rust','private','MIT','2026-01-01','2026-02-01')")
        self.assertEqual(self.db.execute("SELECT github_id,language,visibility,license FROM github_repositories WHERE project_id='p'").fetchone(),(42,'Rust','private','MIT'))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO github_repositories(id,project_id,owner,name,full_name,url,github_id) VALUES ('r2','p2','owner','repo','owner/repo','https://github.com/owner/repo',42)")
    def test_import_board_categories_and_project_isolation(self):
        self.db.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('imported','w','Imported','IMPORTED')")
        self.db.executemany("INSERT INTO project_columns(id,project_id,name,position,category) VALUES (?,?,?,?,?)", [
            ('i1','imported','Pending',0,'pending'),
            ('i2','imported','In Development',1,'active'),
            ('i3','imported','Review',2,'custom'),
            ('i4','imported','Done',3,'completed'),
        ])
        self.assertEqual(self.db.execute("SELECT name,category FROM project_columns WHERE project_id='imported' ORDER BY position").fetchall(),[
            ('Pending','pending'),('In Development','active'),('Review','custom'),('Done','completed')
        ])
        self.assertEqual(self.db.execute("SELECT title FROM tasks WHERE id='t'").fetchone()[0],'Existing task')
        self.assertEqual(self.db.execute("SELECT count(*) FROM project_columns WHERE project_id='imported'").fetchone()[0],4)
        self.assertEqual(self.db.execute("SELECT count(*) FROM project_columns WHERE project_id='p'").fetchone()[0],6)
    def test_import_metadata_and_board_rollback(self):
        self.db.execute('BEGIN')
        self.db.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('rollback','w','Rollback','ROLLBACK')")
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO project_columns(id,project_id,name,position,category) VALUES ('bad','rollback','Bad',0,'unknown')")
        self.db.rollback()
        self.assertIsNone(self.db.execute("SELECT id FROM projects WHERE id='rollback'").fetchone())

if __name__=='__main__':unittest.main(verbosity=2)
