"""Independent checks of the actual SQL migrations; no claim about native Rust compilation."""
import pathlib, sqlite3, tempfile, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
V1, V2 = [(ROOT / 'src-tauri/migrations' / f).read_text() for f in ('001_initial.sql','002_productivity.sql')]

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
        self.db.commit()
    def tearDown(self):
        self.db.close(); self.temp.cleanup()
    def test_migration_preserves_old_tasks(self):
        self.assertEqual(self.db.execute("SELECT title,cycle_id FROM tasks WHERE id='t'").fetchone(), ('Existing task',None))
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

if __name__=='__main__':unittest.main(verbosity=2)
