# Verificación de la entrega 1.0.0

## Matriz de evidencia de seis etapas

| Etapa/área | Evidencia inspeccionada | Límite / aceptación pendiente |
|---|---|---|
| Fundamentos y persistencia | Documentación de entrega y resultados anteriores | No se repitieron aquí; no equivalen a instalación limpia |
| UI y dominio | Código/documentación de alcance | Sin aceptación visual, teclado ni recorrido nativo independiente |
| Integraciones GitHub | Descripción de código y documentación | No se probaron solicitudes reales, OAuth ni repos privados en esta auditoría |
| Wiki | Implementación descrita y resultados automatizados previos | Heurística; sin WebView, red real/cancelación de producción ni semántica completa |
| Architecture | `src-tauri/src/architecture.rs`, `Architecture.tsx`; tests Rust y verificaciones abajo | Grafo estructural desde Wiki activa; imports/calls no detectados por Wiki y se informan como no disponibles. Sin validación visual/Tauri nativa |
| Distribución/plataformas | Requisitos y scripts documentados | No se afirma prueba nativa, Monterey, Windows, ARM, empaquetado ni firma |

### Resultados ejecutados para esta actualización

- `npm run check` — correcto, TypeScript y ESLint.
- `npm test` — correcto: 9 pruebas Vitest.
- `npm run build:web` — correcto: 1846 módulos; bundle JavaScript 536,61 kB, aviso por superar 500 kB.
- `python3 tests/test_product_schema.py -v` — correcto: 24 pruebas.
- `cargo test --locked --lib architecture::tests` — correcto: 1 prueba de escape Mermaid.
- `cargo check --locked` — correcto; un aviso existente por `Run.files` sin uso.
- `cargo test --locked` — correcto: 31 pruebas en 5 suites.
- `rustfmt --edition 2021 src/architecture.rs` — aplicado al módulo nuevo; `git diff --check` correcto.

Architecture lee la generación Wiki activa, cachea por proyecto/revisión/engine y construye relaciones estructurales. La vista ofrece búsqueda, filtro por tipo, selección, zoom, desplazamiento, pantalla completa y exportación Mermaid/SVG/PNG. Los proveedores DeepWiki-Open/GitDiagram están no configurados/no disponibles; no hay cliente MCP en DevFlow y no se envían fuentes.

## Resultados ejecutados

En el entorno de desarrollo actual:

- `npm run check` — correcto (TypeScript y ESLint).
- `npm run test` — correcto: 9 pruebas Vitest.
- `npm run build:web` — correcto: Vite transformó 1845 módulos; aviso de chunk JavaScript de 529,52 kB.
- `python3 tests/test_product_schema.py -v` — correcto: 24 pruebas, incluidas migración/respaldo, identidad GitHub, aislamiento y relaciones commit-tarea.
- `cargo check --locked` — correcto desde `src-tauri`; queda un aviso por el campo `Run.files` sin uso.
- `cargo test --locked` — correcto: 30 pruebas en 5 suites.
- `cargo test --locked --lib wiki::tests` — correcto: 5 pruebas de Wiki, incluida conservación de generación activa si falla la publicación.
- `git diff --check` — correcto.

## Architecture (alcance y límites)

El grafo usa la Wiki cacheada sin volver a leer ni enviar el código fuente. Confirma pertenencia de directorios, archivos, lenguaje y símbolos según el índice Wiki. Imports, llamadas, endpoints y flujos de datos no se deducen y permanecen explícitamente no disponibles. El caché se separa por proyecto, revisión y versión del motor; si no existe Wiki activa, se solicita generarla primero.

La exportación del grafo se verifica en código, pero no se probó en un navegador/Tauri nativo. DeepWiki-Open y GitDiagram no tienen adaptadores funcionales en DevFlow: no se envía información a esos servicios. Persisten pendientes pruebas de aislamiento/cache de Architecture, uso con WebView real y validación manual de accesibilidad/interacción.

## Wiki (validación limitada)

La implementación incluye migraciones de esquema 005/006, selector nativo local, lectura autenticada de repositorios vinculados a una revisión GitHub fijada, análisis Tree-sitter acotado, estado/progreso por proyecto, cancelación y publicación transaccional de generaciones. La vista contextual permite elegir fuente local o GitHub vinculado, buscar, navegar archivos/símbolos, consultar Markdown guardado offline y exportarlo.

El análisis de manifiestos, frameworks, rutas, entradas, comandos Tauri y SQL es parcial/heurístico; los hallazgos se presentan como detecciones o inferencias con limitaciones. No se ha verificado la compatibilidad MSRV/ABI de todas las gramáticas Tree-sitter con Rust 1.77.2 ni ejecutado la integración Wiki dentro de un WebView Tauri. La validación anterior no prueba llamadas GitHub reales, cancelación de red en producción ni fidelidad semántica completa. No se debe tratar esta implementación como aceptación completa.

### Incrementalidad y frescura en desarrollo

Las generaciones nuevas guardan SHA-256 por contenido y revisión local determinista; se reutilizan símbolos por ruta y hash si coincide la versión del analizador. El árbol activo se reemplaza en transacción y el texto fuente no se incluye en generaciones nuevas. La frescura local vuelve a recorrer la carpeta seleccionada; GitHub se informa como desconocido porque no se consulta el SHA actual de la rama. Cambiar de carpeta local marca desactualizada. El parser enumera declaraciones/signaturas disponibles para las gramáticas instaladas, no resuelve llamadas/imports dinámicos ni equivale a un compilador. No hay aún reporte explícito de altas/modificaciones/bajas/renombres, límites configurables, navegador de contenido fuente on-demand ni fixture de respuestas GitHub.

## Cambios de almacenamiento (pendientes de repetir en esta revisión)

- La ruta de producción ahora se elige explícitamente por plataforma; probar en macOS `~/Library/Application Support/DevFlow/` y Windows `%LOCALAPPDATA%\DevFlow\`.
- La primera migración desde el directorio anterior conserva origen y respaldo, verifica integridad y rechaza conflicto si ya existe la base nueva.
- `cargo test --locked --lib storage_tests` — correcto (1 prueba de copia, verificación, conservación del origen y conflicto).
- `cargo test --locked --test storage` — correcto (3 pruebas).
- `cargo check --locked` — correcto. Aún falta validación nativa en Windows/Monterey y cobertura de selección de rutas por plataforma.

### Auditoría de seguimiento

Se añadió un registro persistente JSON al finalizar la copia de legado, con fecha, origen, destino, resultados de integridad y recuento de proyectos. Si el registro identifica el mismo origen, los siguientes arranques aceptan ambas bases sin sobrescribir ni eliminar el origen; la rutina de copia, por sí sola, mantiene el rechazo a un destino previo. Se registra una intención para reintentar si el proceso se interrumpe y sólo se aparta un destino si está dañado, sin borrarlo. Validación: `cargo test --locked --lib database::storage_tests` (1 prueba) y `cargo test --locked` (31 pruebas). El mecanismo no ofrece coordinación entre procesos durante copia inicial; comprobar también inicio simultáneo en plataforma nativa antes de distribuir.

No se ejecutó la app en un WebView nativo. Por ello las rutas visuales, interacción real de puntero/teclado, arrastre entre panel y tarjetas, persistencia al reiniciar y operación offline deben validarse manualmente en Tauri con una base de prueba. Tampoco se probaron credenciales ni solicitudes reales a GitHub, compilación nativa Monterey Intel/Apple Silicon, cargo-xwin, Windows, firma o empaquetado.

## Lista de aceptación para el equipo de destino

La implementación incluye estado por proyecto/recurso, ETag por página, paginación hasta 100 páginas por categoría, reintentos limitados con espera cancelable, modos manual/al abrir/periódico, cola global serial y preservación aditiva de caché. Esto describe el código, no una aceptación: falta probar con GitHub real la sincronización incremental, modos automáticos, reintentos, cancelación durante solicitudes y conservación offline ante fallos.

1. Repetir las comprobaciones anteriores en el equipo destino y ejecutar `cargo fmt --all -- --check` desde `src-tauri`.
2. Ejecutar `npm run dev` con una base de prueba. Verificar onboarding, preferencias tras reinicio, dos espacios aislados, proyecto activo y acceso a IDs archivados/ajenos, Kanban (arrastre, cancelación Escape, autodesplazamiento y alternativas de teclado), panel de commits (ancho/visibilidad por proyecto), vínculo/desvínculo y cache offline. Revisar selectores de proyecto/espacio, filtros y edición en temas claro/oscuro; probar teclado y menús contextuales cerca de los bordes y con ventanas estrechas. Confirmar que la vista de proyectos conserva cuadrícula/lista y muestra actividad, tareas, lenguaje y estado de sincronización.
3. Verificar respaldo, restauración preventiva, importación de paquete como copia, rollback ante paquete inválido y migración desde etapa 02. Usar datos de prueba y cerrar otras instancias.
4. Probar GitHub público sin token y privado con token de solo lectura: errores, rate limits, 304/ETag por página, paginación de cada categoría, repositorio renombrado/transferido, force-push, eliminación remota y conservación de caché/tareas/documentos. Verificar listado paginado de repositorios, filtros/selección múltiple, importación de varios y reintento de errores; comprobar que repositorios ya importados no se duplican y que los proyectos nuevos pertenecen al espacio de trabajo activo sin alterar tableros o tareas existentes. Probar modos manual, al abrir y periódico mientras la app permanece abierta; cancelar sincronizaciones durante la red y comprobar caché offline ante fallos. Comprobar desconexión y no persistencia del token.
5. Compilar y probar app/DMG en Monterey Intel, Apple Silicon y NSIS/WebView2 en Windows 10/11. Probar arranque desde una instalación limpia sin Node/Rust. Ejecutar auditorías de dependencias y revisar firma/notarización antes de producción.

La etiqueta de versión 1.0.0 corresponde al alcance de la candidata, no a una certificación de estabilidad. Véanse las limitaciones detalladas en README y ROADMAP.
