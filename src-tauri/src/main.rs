#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
fn main() { if let Err(error) = devflow_lib::run() { eprintln!("No se pudo iniciar DevFlow: {error}"); std::process::exit(1); } }
