use crate::{database::Database, errors::AppResult, services::{self, DatabaseInfo}};
#[tauri::command]
pub fn database_info(db: tauri::State<'_, Database>) -> AppResult<DatabaseInfo> { services::info(db.inner()) }
use serde_json::Value;
use crate::product;
#[tauri::command] pub fn snapshot(db:tauri::State<'_,Database>)->AppResult<Value>{product::snapshot(db.inner())}
#[tauri::command] pub fn save_entity(db:tauri::State<'_,Database>,table:String,id:Option<String>,scope:Option<String>,values:Value,labels:Option<Vec<String>>)->AppResult<String>{product::save_with_labels(db.inner(),&table,id,scope,values,labels)}
#[tauri::command] pub fn delete_entity(db:tauri::State<'_,Database>,table:String,id:String)->AppResult<()>{product::remove(db.inner(),&table,&id)}
#[tauri::command] pub fn move_task(db:tauri::State<'_,Database>,id:String,status:String,before:Option<String>)->AppResult<()>{product::move_task(db.inner(),&id,&status,before)}
#[tauri::command] pub fn set_labels(db:tauri::State<'_,Database>,id:String,labels:Vec<String>)->AppResult<()>{product::set_labels(db.inner(),&id,labels)}
#[tauri::command] pub fn save_setting(db:tauri::State<'_,Database>,key:String,value:String)->AppResult<()>{product::setting(db.inner(),&key,&value)}
#[tauri::command] pub fn create_backup(db:tauri::State<'_,Database>)->AppResult<String>{product::backup(db.inner())}
#[tauri::command] pub fn list_backups(db:tauri::State<'_,Database>)->AppResult<Value>{product::list_backups(db.inner())}
#[tauri::command] pub fn restore_backup(db:tauri::State<'_,Database>,name:String)->AppResult<String>{product::restore(db.inner(),&name)}
#[tauri::command] pub fn import_issue(db:tauri::State<'_,Database>,project:String,key:String)->AppResult<String>{product::import_issue(db.inner(),&project,&key)}
#[tauri::command] pub fn export_workspace(db:tauri::State<'_,Database>,id:String)->AppResult<String>{product::export_workspace(db.inner(),&id)}
#[tauri::command] pub fn import_workspace(db:tauri::State<'_,Database>,content:String)->AppResult<String>{product::import_workspace(db.inner(),&content)}
#[tauri::command] pub fn open_data_folder(db:tauri::State<'_,Database>,kind:String)->AppResult<()>{product::open_data_folder(db.inner(),&kind)}
#[tauri::command] pub fn refresh_issue(db:tauri::State<'_,Database>,project:String,key:String)->AppResult<String>{product::refresh_issue(db.inner(),&project,&key)}
#[tauri::command] pub fn open_repository(db:tauri::State<'_,Database>,id:String)->AppResult<()>{product::open_repository(db.inner(),&id)}
