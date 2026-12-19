# Formyx — cambio de identidad

Base verificada: `a438a3e` (main). Esta revisión no cambia la versión 1.0.0 ni la URL del repositorio.

- Logo: WebP original de 1024 × 1024, conservado byte por byte en public/formyx.webp. PNG e iconos ICO e ICNS generados con Tauri CLI a partir del original; favicon PNG de 32 px.
- Marca visible: Formyx en la ventana, carga inicial, navegación, onboarding, Wiki, Acerca de, README y metadatos del bundle. Tema claro violeta #694185 y oscuro #A78BCA por defecto; se mantienen los colores elegidos por el usuario.
- Identidad técnica estable: identificador com.andresbaez.devflow, crate y ejecutable Rust, carpetas DevFlow, archivo devflow.sqlite3, formato y extensión de exportación y servicio del almacén seguro. No hay cambios de esquema ni en las credenciales de GitHub.

## Validación

- TypeScript y ESLint: correctos.
- Vitest: 12/12; SQLite: 32/32.
- Build web: correcta; el paquete principal aún supera el umbral de advertencia de 500 kB.
- Se verificaron dimensiones PNG, encabezados ICO/ICNS, copia exacta del recurso web y conservación de la configuración de seguridad/compatibilidad.
- El entorno no dispone de Cargo; la compilación y pruebas Rust completas y sustitución del instalador anterior en macOS/Windows siguen pendientes. El cambio de marca no equivale a una certificación de compatibilidad.
