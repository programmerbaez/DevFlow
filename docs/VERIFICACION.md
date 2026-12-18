# Verificación de la entrega 1.0.0

## Resultados ejecutados

En el entorno de desarrollo actual:

- `npm run check` — correcto (TypeScript y ESLint).
- `npm run test` — correcto: 9 pruebas Vitest.
- `npm run build:web` — correcto: Vite transformó 1844 módulos; aviso de chunk JavaScript mayor de 500 kB sin minificar.
- `python3 tests/test_product_schema.py -v` — correcto: 24 pruebas, incluidas migración/respaldo, identidad GitHub, aislamiento y relaciones commit-tarea.
- `cargo check --locked` — correcto desde `src-tauri`.
- `cargo test --locked` — correcto: 24 pruebas en 5 suites; cubre lock/cancelación, reintentos, ETag/estado y preservación de caché.
- `git diff --check` — correcto.

## Cambios de almacenamiento (pendientes de repetir en esta revisión)

- La ruta de producción ahora se elige explícitamente por plataforma; probar en macOS `~/Library/Application Support/DevFlow/` y Windows `%LOCALAPPDATA%\DevFlow\`.
- La primera migración desde el directorio anterior conserva origen y respaldo, verifica integridad y rechaza conflicto si ya existe la base nueva.
- `cargo test --locked --lib storage_tests` — correcto (1 prueba de copia, verificación, conservación del origen y conflicto).
- `cargo test --locked --test storage` — correcto (3 pruebas).
- `cargo check --locked` — correcto. Aún falta validación nativa en Windows/Monterey y cobertura de selección de rutas por plataforma.

No se ejecutó la app en un WebView nativo. Por ello las rutas visuales, interacción real de puntero/teclado, arrastre entre panel y tarjetas, persistencia al reiniciar y operación offline deben validarse manualmente en Tauri con una base de prueba. Tampoco se probaron credenciales ni solicitudes reales a GitHub, compilación nativa Monterey Intel/Apple Silicon, cargo-xwin, Windows, firma o empaquetado.

## Lista de aceptación para el equipo de destino

La implementación incluye estado por proyecto/recurso, ETag por página, paginación hasta 100 páginas por categoría, reintentos limitados con espera cancelable, modos manual/al abrir/periódico, cola global serial y preservación aditiva de caché. Esto describe el código, no una aceptación: falta probar con GitHub real la sincronización incremental, modos automáticos, reintentos, cancelación durante solicitudes y conservación offline ante fallos.

1. Repetir las comprobaciones anteriores en el equipo destino y ejecutar `cargo fmt --all -- --check` desde `src-tauri`.
2. Ejecutar `npm run dev` con una base de prueba. Verificar onboarding, preferencias tras reinicio, dos espacios aislados, proyecto activo y acceso a IDs archivados/ajenos, Kanban (arrastre, cancelación Escape, autodesplazamiento y alternativas de teclado), panel de commits (ancho/visibilidad por proyecto), vínculo/desvínculo y cache offline. Revisar selectores de proyecto/espacio, filtros y edición en temas claro/oscuro; probar teclado y menús contextuales cerca de los bordes y con ventanas estrechas. Confirmar que la vista de proyectos conserva cuadrícula/lista y muestra actividad, tareas, lenguaje y estado de sincronización.
3. Verificar respaldo, restauración preventiva, importación de paquete como copia, rollback ante paquete inválido y migración desde etapa 02. Usar datos de prueba y cerrar otras instancias.
4. Probar GitHub público sin token y privado con token de solo lectura: errores, rate limits, 304/ETag por página, paginación de cada categoría, repositorio renombrado/transferido, force-push, eliminación remota y conservación de caché/tareas/documentos. Verificar listado paginado de repositorios, filtros/selección múltiple, importación de varios y reintento de errores; comprobar que repositorios ya importados no se duplican y que los proyectos nuevos pertenecen al espacio de trabajo activo sin alterar tableros o tareas existentes. Probar modos manual, al abrir y periódico mientras la app permanece abierta; cancelar sincronizaciones durante la red y comprobar caché offline ante fallos. Comprobar desconexión y no persistencia del token.
5. Compilar y probar app/DMG en Monterey Intel, Apple Silicon y NSIS/WebView2 en Windows 10/11. Probar arranque desde una instalación limpia sin Node/Rust. Ejecutar auditorías de dependencias y revisar firma/notarización antes de producción.

La etiqueta de versión 1.0.0 corresponde al alcance de la candidata, no a una certificación de estabilidad. Véanse las limitaciones detalladas en README y ROADMAP.
