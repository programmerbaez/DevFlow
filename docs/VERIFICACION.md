# Verificación de la entrega 1.0.0

## Resultados ejecutados

En el entorno de desarrollo actual:

- `npm run check` — correcto (TypeScript y ESLint).
- `npm run test` — correcto: 9 pruebas Vitest.
- `npm run build:web` — correcto: Vite transformó 1844 módulos; aviso de chunk JavaScript mayor de 500 kB sin minificar.
- `python3 tests/test_product_schema.py -v` — correcto: 21 pruebas, incluidas migración/respaldo, aislamiento y relaciones commit-tarea.
- `cargo check --locked` — correcto desde `src-tauri`.
- `cargo test --locked` — correcto: 11 pruebas en 5 suites.
- `git diff --check` — correcto.

## Cambios de almacenamiento (pendientes de repetir en esta revisión)

- La ruta de producción ahora se elige explícitamente por plataforma; probar en macOS `~/Library/Application Support/DevFlow/` y Windows `%LOCALAPPDATA%\DevFlow\`.
- La primera migración desde el directorio anterior conserva origen y respaldo, verifica integridad y rechaza conflicto si ya existe la base nueva.
- `cargo test --locked --lib storage_tests` — correcto (1 prueba de copia, verificación, conservación del origen y conflicto).
- `cargo test --locked --test storage` — correcto (3 pruebas).
- `cargo check --locked` — correcto. Aún falta validación nativa en Windows/Monterey y cobertura de selección de rutas por plataforma.

No se ejecutó la app en un WebView nativo. Por ello las rutas visuales, interacción real de puntero/teclado, arrastre entre panel y tarjetas, persistencia al reiniciar y operación offline deben validarse manualmente en Tauri con una base de prueba. Tampoco se probaron credenciales ni solicitudes reales a GitHub, compilación nativa Monterey Intel/Apple Silicon, cargo-xwin, Windows, firma o empaquetado.

## Lista de aceptación para el equipo de destino

1. Repetir las comprobaciones anteriores en el equipo destino y ejecutar `cargo fmt --all -- --check` desde `src-tauri`.
2. Ejecutar `npm run dev` con una base de prueba. Verificar onboarding, preferencias tras reinicio, dos espacios aislados, proyecto activo y acceso a IDs archivados/ajenos, Kanban (arrastre, cancelación Escape, autodesplazamiento y alternativas de teclado), panel de commits (ancho/visibilidad por proyecto), vínculo/desvínculo y cache offline.
3. Verificar respaldo, restauración preventiva, importación de paquete como copia, rollback ante paquete inválido y migración desde etapa 02. Usar datos de prueba y cerrar otras instancias.
4. Probar GitHub público sin token y privado con token de solo lectura: errores, límites, categorías parciales, Projects v2, paginación de commits, ramas, cambio de repo y asociaciones many-to-many. Verificar listado paginado de repositorios, filtros/selección múltiple, importación de varios y reintento de errores; comprobar que repositorios ya importados no se duplican y que los proyectos nuevos pertenecen al espacio de trabajo activo sin alterar tableros o tareas existentes. Comprobar desconexión y no persistencia del token.
5. Compilar y probar app/DMG en Monterey Intel, Apple Silicon y NSIS/WebView2 en Windows 10/11. Probar arranque desde una instalación limpia sin Node/Rust. Ejecutar auditorías de dependencias y revisar firma/notarización antes de producción.

La etiqueta de versión 1.0.0 corresponde al alcance de la candidata, no a una certificación de estabilidad. Véanse las limitaciones detalladas en README y ROADMAP.
