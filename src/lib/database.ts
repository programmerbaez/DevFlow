import { invoke } from '@tauri-apps/api/core';

export interface DatabaseInfo {
  path: string;
  bytes: number;
  schemaVersion: number;
  journalMode: string;
  foreignKeys: boolean;
}

/** Disponible en la aplicación nativa; el navegador no tiene acceso a SQLite. */
export function getDatabaseInfo(): Promise<DatabaseInfo> {
  return invoke<DatabaseInfo>('database_info');
}
