# Instrucciones permanentes para agentes de programación

Formyx (antes DevFlow) es una aplicación local-first, MIT, desarrollada por Andrés Báez. Lee README, STRUCTURE, ROADMAP y docs/VERIFICACION antes de modificar.

- Equipo principal: MacBook Pro A1707 Intel, macOS Monterey 12.7.6, VS Code, Zsh, MacPorts opcional. No instalar Homebrew, Docker, Electron ni modificar configuraciones globales sin permiso.
- Objetivos: macOS 12+ Intel/ARM64 y Windows 10+ x64; ARM64 Windows adicional. No afirmar compatibilidad sin comprobar compilación y ejecución.
- Mantener Rust/Tauri y SQLite como fuente persistente. React/TypeScript estricto. Contexto React para el estado compartido. No introducir datos ficticios permanentes.
- Separar lógica de dominio, datos, IPC, integraciones y componentes. Añadir migraciones versionadas; no reescribir migraciones aplicadas ni borrar bases de datos.
- Las migraciones que transforman datos existentes deben crear un respaldo consistente antes de aplicarse. Para el esquema 003, verificar conservación y aislamiento con `python3 tests/test_product_schema.py -v`.
- SQL parametrizado; identificadores dinámicos exclusivamente desde listas permitidas. Validar UUID, campos, ámbitos y relaciones desde Rust. Usar transacciones para cambios relacionados.
- No guardar tokens, contraseñas ni secretos en SQLite, localStorage, repositorio, logs o archivos de configuración. Sesiones GitHub recordadas solo mediante Keychain/Credential Manager desde Rust; nunca exponerlas por IPC. No enviar datos sin acción explícita. La integración GitHub es de lectura.
- Mantener permisos mínimos de Tauri y CSP. No permitir HTML remoto privilegiado, comandos arbitrarios ni acceso indiscriminado al sistema de archivos.
- Conservar portabilidad y funcionamiento sin conexión. Evitar nuevos procesos y dependencias innecesarias. Revisar MSRV, SDK y WebView antes de cambiar versiones.
- Mantener las rutas contextuales del proyecto aisladas por workspace. El DnD de tarjetas/columnas/commits debe persistir por comandos existentes y conservar alternativas de teclado; no introducir dependencias sin justificar.
- Al modificar: ejecutar `npm run check`, `npm run test`, `npm run build:web` y `cargo test` cuando el entorno lo permita. Ejecutar las pruebas SQL opcionales. Generar y conservar lockfiles tras resolver dependencias. No inventar resultados.
- Actualizar documentación y CHANGELOG. Commits pequeños y descriptivos en español; no hacer push, publicar releases ni modificar datos reales sin autorización.
- No eliminar funciones existentes para resolver errores. Reportar limitaciones y pruebas no ejecutadas. No presentar el número de versión 1.0.0 como garantía de estabilidad.
