use crate::errors::{AppError, AppResult};
use rusqlite::{Connection, TransactionBehavior};
use std::{
    path::{Path, PathBuf},
    sync::Mutex,
    time::Duration,
};

pub const SCHEMA_VERSION: i64 = 8;
const INITIAL: &str = include_str!("../../migrations/001_initial.sql");
const SECOND: &str = include_str!("../../migrations/002_productivity.sql");
const THIRD: &str = include_str!("../../migrations/003_dynamic_boards_github.sql");
const FOURTH: &str = include_str!("../../migrations/004_github_repo_import.sql");
const FIFTH: &str = include_str!("../../migrations/005_wiki.sql");
const SIXTH: &str = include_str!("../../migrations/006_wiki_runs.sql");
const SEVENTH: &str = include_str!("../../migrations/007_architecture.sql");
const EIGHTH: &str = include_str!("../../migrations/008_analysis_providers.sql");

/// Selects DevFlow's stable product directory and imports the previous Tauri
/// location once, without removing either database.
pub fn storage_path(tauri_data_dir: &Path) -> AppResult<PathBuf> {
    let base = if cfg!(target_os = "macos") {
        tauri_data_dir
            .parent()
            .and_then(Path::parent)
            .map(Path::to_path_buf)
            .or_else(|| {
                std::env::var_os("HOME")
                    .map(PathBuf::from)
                    .map(|home| home.join("Library/Application Support"))
            })
            .map(|parent| parent.join("DevFlow"))
            .ok_or_else(|| {
                AppError::new(
                    "storage_path",
                    "No se pudo resolver el directorio personal.",
                )
            })?
    } else if cfg!(target_os = "windows") {
        std::env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .map(|local| local.join("DevFlow"))
            .or_else(|| {
                tauri_data_dir
                    .parent()
                    .and_then(Path::parent)
                    .map(Path::to_path_buf)
                    .map(|roaming| roaming.parent().unwrap_or(&roaming).join("Local/DevFlow"))
            })
            .ok_or_else(|| AppError::new("storage_path", "No se pudo resolver LOCALAPPDATA."))?
    } else {
        tauri_data_dir.to_path_buf()
    };
    std::fs::create_dir_all(&base)?;
    let target = base.join("devflow.sqlite3");
    #[cfg(target_os = "macos")]
    let legacy = tauri_data_dir.join("devflow.sqlite3");
    #[cfg(target_os = "windows")]
    let legacy_candidates = {
        let mut paths = vec![tauri_data_dir.join("devflow.sqlite3")];
        if let Some(roaming) = std::env::var_os("APPDATA") {
            paths.push(PathBuf::from(roaming).join("com.andresbaez.devflow/devflow.sqlite3"));
        }
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            paths.push(PathBuf::from(local).join("com.andresbaez.devflow/devflow.sqlite3"));
        }
        paths
    };
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let legacy: Option<PathBuf> = None;
    #[cfg(target_os = "macos")]
    let legacy_candidates = vec![legacy];
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let legacy_candidates: Vec<PathBuf> = Vec::new();
    let existing_sources: Vec<_> = legacy_candidates
        .into_iter()
        .filter(|path| path.is_file())
        .collect();
    if existing_sources.len() > 1 {
        let completed = existing_sources
            .iter()
            .filter(|source| migration_source_matches(&migration_marker(&target), source))
            .count();
        if completed != existing_sources.len() {
            return Err(AppError::new(
                "storage_conflict",
                "Se encontraron varias bases anteriores; no se modificará ninguna.",
            ));
        }
    }
    let mut sources = Vec::new();
    for old in existing_sources {
        if target.exists() {
            let marker = migration_marker(&target);
            if marker.exists() && migration_source_matches(&marker, &old) {
                continue;
            }
            if migration_pending_source(&target).as_deref() == Some(old.as_path()) {
                sources.push(old);
                continue;
            } else {
                return Err(AppError::new(
                    "storage_conflict",
                    "Existen bases de datos antigua y nueva; no se sobrescribirá ninguna.",
                ));
            }
        }
        sources.push(old);
    }
    if let Some(old) = sources.first() {
        migrate_legacy_database(old, &target)?;
    }
    for dir in ["settings", "projects", "exports", "logs"] {
        std::fs::create_dir_all(base.join(dir))?;
    }
    Ok(target)
}

fn migration_marker(target: &Path) -> PathBuf {
    target.with_extension("migration.json")
}

fn migration_source_matches(marker: &Path, source: &Path) -> bool {
    let Ok(bytes) = std::fs::read(marker) else {
        return false;
    };
    let Ok(record) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
        return false;
    };
    record["source"].as_str() == Some(source.to_string_lossy().as_ref())
        && record["destination"].as_str()
            == Some(marker.with_extension("sqlite3").to_string_lossy().as_ref())
        && record["integrity"].as_str() == Some("ok")
}

fn migration_pending_source(target: &Path) -> Option<PathBuf> {
    std::fs::read_to_string(target.with_extension("migration.pending"))
        .ok()
        .map(PathBuf::from)
}

fn migrate_legacy_database(source: &Path, target: &Path) -> AppResult<()> {
    if target.exists() && migration_pending_source(target).as_deref() != Some(source) {
        return Err(AppError::new(
            "storage_conflict",
            "Ya existe una base de destino; no se sobrescribirá.",
        ));
    }
    let target_parent = target
        .parent()
        .filter(|path| !path.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("."));
    std::fs::create_dir_all(target_parent)?;
    std::fs::create_dir_all(target_parent.join("backups"))?;
    if target.exists() {
        if migration_source_matches(&migration_marker(target), source) {
            return Ok(());
        }
        let existing = Connection::open(target)?;
        let existing_integrity: String =
            existing.query_row("PRAGMA integrity_check", [], |row| row.get(0))?;
        if existing_integrity == "ok" {
            return Err(AppError::new(
                "storage_conflict",
                "El destino existente está íntegro; no se reemplazará.",
            ));
        }
        drop(existing);
        let damaged = target.with_extension(format!("damaged-{}.sqlite3", uuid::Uuid::new_v4()));
        std::fs::rename(target, damaged)?;
    }
    let source_conn = Connection::open(source)?;
    let integrity: String =
        source_conn.query_row("PRAGMA integrity_check", [], |row| row.get(0))?;
    if integrity != "ok" {
        return Err(AppError::new(
            "storage_integrity",
            "La base antigua no supera la comprobación de integridad.",
        ));
    }
    let backup = target_parent.join(format!(
        "devflow-legacy-backup-{}.sqlite3",
        uuid::Uuid::new_v4()
    ));
    let mut backup_conn = Connection::open(&backup)?;
    {
        let backup_api = rusqlite::backup::Backup::new(&source_conn, &mut backup_conn)?;
        backup_api.run_to_completion(100, Duration::from_millis(10), None)?;
    }
    let staging = target.with_extension(format!("migration-{}.sqlite3", uuid::Uuid::new_v4()));
    let intent = target.with_extension("migration.pending");
    if !intent.exists() {
        std::fs::write(&intent, source.to_string_lossy().as_bytes())?;
    }
    std::fs::copy(&backup, &staging)?;
    let verify = Connection::open(&staging)?;
    let checked: String = verify.query_row("PRAGMA integrity_check", [], |row| row.get(0))?;
    let old_projects: i64 =
        source_conn.query_row("SELECT count(*) FROM projects", [], |row| row.get(0))?;
    let new_projects: i64 =
        verify.query_row("SELECT count(*) FROM projects", [], |row| row.get(0))?;
    drop(verify);
    drop(backup_conn);
    if checked != "ok" || old_projects != new_projects {
        let _ = std::fs::remove_file(&staging);
        let _ = std::fs::remove_file(&intent);
        return Err(AppError::new(
            "storage_verification",
            "La copia de la base antigua no pasó la verificación.",
        ));
    }
    if target.exists() {
        let existing = Connection::open(target)?;
        let existing_integrity: String =
            existing.query_row("PRAGMA integrity_check", [], |row| row.get(0))?;
        drop(existing);
        if existing_integrity == "ok"
            && !migration_source_matches(&migration_marker(target), source)
        {
            let _ = std::fs::remove_file(&staging);
            return Err(AppError::new(
                "storage_conflict",
                "El destino existente está íntegro; no se reemplazará.",
            ));
        }
        let damaged = target.with_extension(format!("damaged-{}.sqlite3", uuid::Uuid::new_v4()));
        std::fs::rename(target, damaged)?;
    }
    std::fs::rename(&staging, target)?;
    let marker = migration_marker(target);
    let record = serde_json::json!({
        "completed_at": std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs(),
        "source": source,
        "destination": target,
        "integrity": checked,
        "source_integrity": integrity,
        "projects": new_projects
    });
    let marker_bytes = serde_json::to_vec_pretty(&record)
        .map_err(|error| AppError::new("storage_migration_record", error.to_string()))?;
    std::fs::write(marker, marker_bytes)?;
    let _ = std::fs::remove_file(intent);
    // Keep the backup beside the new database as recovery evidence.
    Ok(())
}

#[cfg(test)]
mod storage_tests {
    use super::*;

    #[test]
    fn legacy_copy_keeps_source_and_refuses_existing_target() {
        let root = std::env::temp_dir().join(format!("devflow-migration-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&root).unwrap();
        let source = root.join("legacy.sqlite3");
        let target = root.join("new").join("devflow.sqlite3");
        let old = Database::open(&source).unwrap();
        old.with_connection(|conn| {
            conn.execute("INSERT INTO workspaces(id,name) VALUES ('test-workspace','Test')", [])?;
            conn.execute("INSERT INTO projects(id,workspace_id,name,prefix) VALUES ('test-project','test-workspace','Project','TEST')", [])?;
            conn.execute("INSERT INTO app_settings(key,value) VALUES ('theme','dark')", [])?;
            Ok(())
        }).unwrap();
        drop(old);

        migrate_legacy_database(&source, &target).unwrap();
        assert!(source.exists());
        let migrated = Connection::open(&target).unwrap();
        assert_eq!(
            migrated
                .query_row("SELECT count(*) FROM projects", [], |r| r.get::<_, i64>(0))
                .unwrap(),
            1
        );
        assert_eq!(
            migrated
                .query_row(
                    "SELECT value FROM app_settings WHERE key='theme'",
                    [],
                    |r| r.get::<_, String>(0)
                )
                .unwrap(),
            "dark"
        );
        assert_eq!(
            migrated
                .query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))
                .unwrap(),
            "ok"
        );
        drop(migrated);
        assert!(migration_marker(&target).exists());
        assert!(migrate_legacy_database(&source, &target).is_err());
        assert!(source.exists());
        let _ = std::fs::remove_dir_all(root);
    }
}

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

    pub fn with_connection<T>(
        &self,
        f: impl FnOnce(&mut Connection) -> AppResult<T>,
    ) -> AppResult<T> {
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
        .query_row("SELECT EXISTS(SELECT 1 FROM projects LIMIT 1)", [], |r| {
            r.get(0)
        })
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
        [1]
        | [1, 2]
        | [1, 2, 3]
        | [1, 2, 3, 4]
        | [1, 2, 3, 4, 5]
        | [1, 2, 3, 4, 5, 6]
        | [1, 2, 3, 4, 5, 6, 7]
        | [1, 2, 3, 4, 5, 6, 7, 8] => {}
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
    if versions.len() < 4 {
        let tx4 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        tx4.execute_batch(FOURTH)?;
        tx4.execute("INSERT INTO schema_migrations(version) VALUES (4)", [])?;
        tx4.commit()?;
    }
    let has_v5 = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=5)",
        [],
        |r| r.get::<_, bool>(0),
    )?;
    if !has_v5 {
        let tx5 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        tx5.execute_batch(FIFTH)?;
        tx5.execute("INSERT INTO schema_migrations(version) VALUES (5)", [])?;
        tx5.commit()?;
    }
    let has_v6 = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=6)",
        [],
        |r| r.get::<_, bool>(0),
    )?;
    if !has_v6 {
        let tx6 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        tx6.execute_batch(SIXTH)?;
        tx6.execute("INSERT INTO schema_migrations(version) VALUES (6)", [])?;
        tx6.commit()?;
    }
    let has_v7 = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=7)",
        [],
        |r| r.get::<_, bool>(0),
    )?;
    if !has_v7 {
        let tx7 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        tx7.execute_batch(SEVENTH)?;
        tx7.execute("INSERT INTO schema_migrations(version) VALUES (7)", [])?;
        tx7.commit()?;
    }
    let has_v8 = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=8)",
        [],
        |r| r.get::<_, bool>(0),
    )?;
    if !has_v8 {
        let tx8 = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        tx8.execute_batch(EIGHTH)?;
        tx8.execute("INSERT INTO schema_migrations(version) VALUES (8)", [])?;
        tx8.commit()?;
    }
    Ok(())
}
