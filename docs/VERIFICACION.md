# Verificación de la entrega 1.0.0

## Resultados ejecutados en el entorno de generación

- 24/24 pruebas independientes del esquema SQLite: 8 originales y 16 adicionales. Se aplicaron las dos migraciones a bases temporales, se verificó conservación de datos, claves foráneas, secuencias, rollback, unicidad, aislamiento entre proyectos, asignaciones, jerarquía de documentos, borrado en cascada y consistencia del respaldo SQL. No prueban los comandos Rust/Tauri.
- 13 archivos fuente TypeScript/TSX transpilados mediante TypeScript global, 0 errores sintácticos. No equivale a `tsc --noEmit` con todas las dependencias instaladas.
- 14 aserciones independientes ejecutadas sobre lógica TypeScript (progreso, vencimientos, traducción, partición/reconstrucción Markdown) usando transpilación CommonJS con dependencias externas no ejecutadas. No equivale a ejecutar Vitest ni renderizar React.
- JSON y TOML válidos; sintaxis Bash verificada con `bash -n`.
- Se conservan pruebas Rust del núcleo y nuevas pruebas del producto; no se han ejecutado.

## Bloqueos y comprobaciones pendientes

El entorno de generación no dispone de Rust/Cargo. `npm install` no terminó dentro del límite de la comprobación de acceso al registro. No se generaron lockfiles, no se ejecutaron `npm run check`, Vitest, `cargo test` ni builds nativos. No se han verificado integraciones remotas con una cuenta GitHub real. PowerShell, firma de código y empaquetado también quedan pendientes. No se han inventado mediciones de rendimiento.

## Lista de aceptación para el equipo de destino

1. Ejecutar `bash scripts/check-env.sh`, `npm install`, `npm run check`, `npm run test`, `npm run build:web` y `cargo test` dentro de `src-tauri`. Generar y conservar lockfiles. Aplicar `cargo fmt --all` y formateo frontend según convenga.
2. Ejecutar `npm run dev` con una base de prueba. Verificar onboarding, preferencias tras reinicio, dos espacios aislados, proyectos y secuencias, CRUD de tareas, etiquetas, responsables, Kanban (arrastrar/reordenar y teclado), ciclos/hitos, jerarquías de documentos, Markdown, reglas y métricas.
3. Verificar respaldo, restauración preventiva, importación de paquete como copia, rollback ante paquete inválido y migración desde etapa 02. Usar datos de prueba y cerrar otras instancias.
4. Probar GitHub público sin token y privado con token de solo lectura: errores, límites, categorías parciales, Projects v2, importación repetida y actualización explícita. Comprobar desconexión y no persistencia del token.
5. Compilar y probar app/DMG en Monterey Intel, Apple Silicon y NSIS/WebView2 en Windows 10/11. Probar arranque desde una instalación limpia sin Node/Rust. Ejecutar auditorías de dependencias y revisar firma/notarización antes de producción.

La etiqueta de versión 1.0.0 corresponde al alcance de la candidata, no a una certificación de estabilidad. Véanse las limitaciones detalladas en README y ROADMAP.
