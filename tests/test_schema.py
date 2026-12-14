"""Independent SQL checks using Python's SQLite; does not test Rust or Tauri."""
import pathlib, sqlite3, tempfile, unittest
SQL = (pathlib.Path(__file__).resolve().parents[1] / 'src-tauri/migrations/001_initial.sql').read_text()
class SchemaTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = pathlib.Path(self.temp.name) / 'test.db'
        self.db = sqlite3.connect(self.path)
        self.db.execute('PRAGMA foreign_keys=ON')
        self.db.executescript(SQL)
        self.db.execute("INSERT INTO workspaces(id,name) VALUES ('w','Workspace')")
        self.db.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('p','w','Project','DEV')")
        self.db.execute("INSERT INTO tasks(id,project_id,number,title) VALUES ('t','p',1,'Task')")
        self.db.commit()
    def tearDown(self):
        self.db.close(); self.temp.cleanup()
    def test_persistence(self):
        self.db.close(); self.db = sqlite3.connect(self.path)
        self.assertEqual(self.db.execute('SELECT title FROM tasks').fetchone()[0], 'Task')
    def test_foreign_key(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO tasks(id,project_id,number,title) VALUES ('x','bad',1,'Task')")
    def test_unique_prefix(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('p2','w','Other','DEV')")
    def test_duplicate_number(self):
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO tasks(id,project_id,number,title) VALUES ('x','p',1,'Task')")
    def test_cross_project_label(self):
        self.db.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('p2','w','Other','ALT')")
        self.db.execute("INSERT INTO labels(id,project_id,name) VALUES ('l','p2','Bug')")
        with self.assertRaises(sqlite3.IntegrityError): self.db.execute("INSERT INTO task_labels VALUES ('t','l','p')")
    def test_completion(self):
        self.db.execute("UPDATE tasks SET status='completed' WHERE id='t'")
        self.assertIsNotNone(self.db.execute('SELECT completed_at FROM tasks').fetchone()[0])
        self.db.execute("UPDATE tasks SET status='pending' WHERE id='t'")
        self.assertIsNone(self.db.execute('SELECT completed_at FROM tasks').fetchone()[0])
    def test_rollback(self):
        self.db.execute("INSERT INTO project_sequences VALUES ('p',1)"); self.db.commit()
        self.db.execute("UPDATE project_sequences SET next_number=2 WHERE project_id='p'")
        self.db.rollback(); self.assertEqual(self.db.execute('SELECT next_number FROM project_sequences').fetchone()[0],1)
    def test_cascade(self):
        self.db.execute("DELETE FROM workspaces WHERE id='w'")
        self.assertEqual(self.db.execute('SELECT count(*) FROM tasks').fetchone()[0],0)
if __name__ == '__main__': unittest.main(verbosity=2)
