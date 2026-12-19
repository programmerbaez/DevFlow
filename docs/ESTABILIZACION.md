# Estabilización de DevFlow — revisión local

Base: main, `536740396afb81cadd8b7ab661e31c22b40a6fee`. Cambios de trabajo sin commit, push ni publicación. No se cambia la versión 1.0.0 ni el esquema 008.

| Área | Corrección | Estado de aceptación |
|---|---|---|
| Datos locales | Ruta macOS Application Support y Windows LOCALAPPDATA; detección de la antigua Library/DevFlow y candidatos duplicados; migración de linaje, bloqueo entre procesos, copia con SHA-256 y registro recuperable. | Pruebas aisladas de SQLite; queda confirmar rutas y permisos nativos. |
| Esquema | Respaldo de bases existentes antes de actualizaciones pendientes; preservación de original y conflicto no destructivo. | Pruebas SQL/SQLite; falta prueba con datos reales de usuario (usar copia). |
| GitHub OAuth | Renovación serializada, persistencia previa a otra llamada, reintento si falla almacén seguro, lectura de vencimientos heredados y desconexión explícita. | Sin sesión real/Keychain/Credential Manager en este entorno. |
| Wiki | Comprobación local sin modificar estado de ejecución ni repetir parser; SHA de rama remota por ID; diferencia de identidad o revisión marca obsolescencia; falta de red conserva cache. | Regresión de más de diez archivos y modificación detectada; red real pendiente. |
| GitDiagram | Verificación pública antes de transmitir el identificador; caché por repositorio e ID; descarte de resultados cuando cambia el vínculo. | No se hizo consulta externa real; resultados previos sin ID se mantienen en SQLite pero no se muestran. |
| Architecture | Exportación PNG con data URI compatible con CSP; captura de puntero; preview de flowchart con zoom y selección, sin ejecutar HTML/JS remoto. | Tres pruebas de parser; render y exportación nativos pendientes. Sintaxis Mermaid completa no implementada. |
| Rendimiento/portabilidad | Vistas Wiki/Architecture diferidas, rutas Vite mediante fileURLToPath (incluido Windows); dependencias JS actualizadas sin saltos de versión mayor. | Build web y auditoría npm; no son pruebas nativas. |
| CI | Workflow de comprobación en runner Intel macOS y Windows; Python, npm, cargo check/test con lockfiles. | Configurado, no ejecutado en GitHub. No publica ni empaqueta. |

## Evidencia ejecutada en Linux

- `npm run check`: TypeScript y ESLint.
- `npm run test`: 12 pruebas (9 existentes y 3 nuevas).
- `npm run build:web`: compilación web, chunk principal 527,90 kB (antes 548,31 kB según historial), Wiki y Architecture separados. Aviso de límite 500 kB subsiste.
- `python3 -m unittest discover -s tests -v`: 32 pruebas SQL.
- 18 pruebas Rust aisladas en un proyecto temporal: módulo de almacenamiento copiado íntegro, núcleo estático de Wiki sin los comandos Tauri y parser. Incluye arranque concurrente, migración de linaje, recuperación de copia exacta, conflicto y frescura de 12 archivos. No corresponde a la suite completa.
- `cargo check --locked` y `cargo test --locked` desde src-tauri: bloqueados por dependencia nativa Linux gobject-2.0 (pkg-config). No se completó comprobación de tipos ni ejecución Tauri, ni se instalaron librerías de sistema. Rustfmt se utilizó para validar sintaxis de módulos modificados, no como certificación de compilación.
- Auditoría npm: 18 avisos iniciales; tras actualización 8 (4 moderados, 1 alto, 3 críticos), incluidos avisos de herramientas de desarrollo y React Router. Las soluciones propuestas requieren saltos de versión mayor. No se declara seguridad completa ni se recomienda distribuir antes de resolver/validar los pendientes.
- No se alteraron permisos CSP, configuración macOS mínima 12.0 ni Cargo.lock. No se instaló Homebrew.

## Pendientes antes de distribuir

1. Ejecutar CI y pruebas en macOS Monterey Intel y Windows 10 real: instalación limpia, reinicio sin importar repos nuevamente, credenciales recordadas/desconexión, concurrencia, recuperación y funcionamiento offline. Comprobar que el respaldo se puede restaurar. La copia inicial requiere un sistema de archivos con enlaces duros (APFS/NTFS típicos).
2. Pruebas reales GitHub (renovación, 401, falta de red, repos renombrados/privados) y GitDiagram (proveedor externo, límites, exportación PNG, cambio de vínculo); usar repositorios de prueba.
3. Revisar avisos restantes npm y dependencias Rust, compatibilidad de las actualizaciones mayores y toolchains. No exponer el servidor de desarrollo a la red.
4. DeepWiki-Open continúa sin adaptador disponible: no se identificó una API pública soportada. No se implementan generación semántica completa de relaciones, rutas y llamadas, ni todos los diagramas Mermaid. No se promete una cuota gratuita ilimitada.
5. Ejecutar empaquetado, firma/notarización y validación de WebView reales; no se ha generado DMG ni NSIS. Mantener macOS 12+ Intel y Windows 10+ como objetivos.

La autorización para commit/push no equivale a aceptación de producción.
