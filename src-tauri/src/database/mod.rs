use crate::errors::{AppError, AppResult};
use rusqlite::{Connection, TransactionBehavior};
use std::{
    path::{Path, PathBuf},
    sync::Mutex,
    time::Duration,
};

pub const SCHEMA_VERSION: i64 = 3;
const INITIAL: &str = include_str!("../../migrations/001_initial.sql");
const SECOND: &str = include_str!("../../migrations/002_productivity.sql");
const THIRD: &str = include_str!("../../migrations/003_dynamic_boards_github.sql");

pub struct Database {
    connection: Mutex<Option<Connection>>,
    path: PathBuf,
}

impl Database {
    pub fn open(path: &Path) -> AppResult<Self> {
        Ok(Self {
            connection: Mutex::new(Some(Self::open_connection(path)?)),
            path: path.to_path_buf(),
        })
    }

    /// Allows the window to display storage errors and retry without replacing data.
    pub fn deferred(path: &Path) -> Self {
        Self {
            connection: Mutex::new(Self::open_connection(path).ok()),
            path: path.to_path_buf(),
        }
    }

    fn open_connection(path: &Path) -> AppResult<Connection> {
        if let Some(parent) = path.parent().filter(|p| !p.as_os_str().is_empty()) {
            std::fs::create_dir_all(parent)?;
        }
        let mut connection = Connection::open(path)?;
        connection.busy_timeout(Duration::from_secs(5))?;
        connection.pragma_update(None, "foreign_keys", "ON")?;
        connection.pragma_update(None, "trusted_schema", "OFF")?;
        migrate(&mut connection, path)?;
        // WAL improves concurrent reading; retain SQLite's full durability setting.
        let mode: String = connection.query_row("PRAGMA journal_mode=WAL", [], |r| r.get(0))?;
        if !mode.eq_ignore_ascii_case("wal") {
            return Err(AppError::new(
                "journal",
                "No se pudo activar WAL en este almacenamiento.",
            ));
        }
        connection.pragma_update(None, "synchronous", "FULL")?;
        Ok(connection)
    }

    pub fn with_connection<T>(&self, f: impl FnOnce(&mut Connection) -> AppResult<T>) -> AppResult<T> {
        let mut conn = self
            .connection
            .lock()
            .map_err(|_| AppError::new("lock", "El almacenamiento no está disponible."))?;
        if conn.is_none() {
            *conn = Some(Self::open_connection(&self.path)?);
        }
        f(conn
            .as_mut()
            .ok_or_else(|| AppError::new("database", "Almacenamiento no disponible."))?)
    }

    pub fn path(&self) -> &Path {
        &self.path
    }
}

fn pre_migration_backup(conn: &Connection, path: &Path) -> AppResult<()> {
    let Some(parent) = path.parent().filter(|p| !p.as_os_str().is_empty()) else {
        return Ok(());
    };
    let has_projects: bool = conn
        .query_row("SELECT EXISTS(SELECT 1 FROM projects LIMIT 1)", [], |r| r.get(0))
        .unwrap_or(false);
    if !has_projects {
        return Ok(());
    }
    let backup_dir = parent.join("backups");
    std::fs::create_dir_all(&backup_dir)?;
    let backup_path = backup_dir.join(format!("devflow-pre-v3-{}.sqlite3", uuid::Uuid::new_v4()));
    conn.execute("VACUUM INTO ?1", [backup_path.to_string_lossy().as_ref()])?;
    Ok(())
}

fn migrate(conn: &mut Connection, path: &Path) -> AppResult<()> {
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let known: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migrations')",
        [],
        |r| r.get(0),
    )?;
    let other: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%')",
        [],
        |r| r.get(0),
    )?;
    if !known && other {
        return Err(AppError::new(
            "schema_version",
            "El archivo no pertenece a DevFlow. No se modificará.",
        ));
    }
    tx.execute_batch(
        "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));",
    )?;
    let versions = {
        let mut stmt = tx.prepare("SELECT version FROM schema_migrations ORDER BY version")?;
        let rows = stmt.query_map([], |r| r.get::<_, i64>(0))?;
        rows.collect::<Result<Vec<_>, _>>()?
    };
    match versions.as_slice() {
        [] => {
            tx.execute_batch(INITIAL)?;
            tx.execute("INSERT INTO schema_migrations(version) VALUES (1)", [])?;
        }
        [1] | [1, 2] | [1, 2, 3] => {}
        _ => {
            return Err(AppError::new(
                "schema_version",
                "Versión de datos desconocida. No se modificará la base de datos.",
            ));
        }
    }
    if versions.len() < 2 {
        tx.execute_batch(SECOND)?;
        tx.execute("INSERT INTO schema_migrations(version) VALUES (2)", [])?;
    }
    let needs_v3 = versions.len() < 3;
    tx.commit()?;

    if needs_v3 {
        if !versions.is_empty() {
            pre_migration_backup(conn, path)?;
        }
        let tx3 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let already: bool = tx3.query_row(
            "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=3)",
            [],
            |r| r.get(0),
        )?;
        if !already {
            tx3.execute_batch(THIRD)?;
            tx3.execute("INSERT INTO schema_migrations(version) VALUES (3)", [])?;
        }
        tx3.commit()?;
    }
    Ok(())
}
