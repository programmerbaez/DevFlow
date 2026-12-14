mod commands;
pub mod product;
pub mod github;
pub mod database;
pub mod domain;
pub mod errors;
pub mod repositories;
pub mod services;
use tauri::Manager;

pub fn run() -> tauri::Result<()> {
    tauri::Builder::default()
        .manage(github::Session::default())
        .setup(|app| {
            let path = app.path().app_data_dir()?.join("devflow.sqlite3");
            let db = database::Database::deferred(&path);
            app.manage(db);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![commands::database_info,commands::snapshot,commands::save_entity,commands::delete_entity,commands::move_task,commands::set_labels,commands::save_setting,commands::create_backup,commands::list_backups,commands::restore_backup,commands::import_issue,commands::export_workspace,commands::import_workspace,commands::open_data_folder,commands::refresh_issue,commands::open_repository,github::github_connect,github::github_disconnect,github::github_repos,github::github_sync,github::github_project])
        .run(tauri::generate_context!())
}
