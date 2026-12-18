# Roadmap — candidata 1.0.0

## Auditoría de seis etapas y propuesta 1.1.0

Las etapas Wiki y Architecture están presentes en código; no equivalen a aceptación. Wiki: pruebas automatizadas previas reportadas abajo, con límites heurísticos y sin WebView/red real. Architecture: grafo sólo de proyecto/directorio/archivo/símbolo desde Wiki activa, cacheado por revisión; imports y calls expresamente no disponibles. DeepWiki-Open (MIT) documenta autohospedaje Docker/Helm, sin API pública/MCP estable documentada; GitDiagram (MIT) documenta MCP público hospedado y `/owner/repo.md`, pero DevFlow carece de cliente MCP y no se verificó soporte de repos privados. Ambos proveedores están indisponibles/no configurados en DevFlow; no se envía código fuente. Ver `docs/ARQUITECTURA.md` y matriz `docs/VERIFICACION.md`.

Propuesta no garantizada: **1.1.0** para consolidar la Wiki/Architecture local, sujeto a completar aceptación pendiente; no es release ni promesa de fecha.

| Área | Código incluido | Estado de validación |
|---|---|---|
| Fundamentos y entorno | Tauri, React, TypeScript, scripts | Sintaxis; compilación pendiente |
| Persistencia | SQLite integrado, 2 migraciones | 24 pruebas SQL independientes correctas |
| Interfaz y navegación | Shell, rutas, temas, onboarding | Sintaxis TS; ejecución nativa pendiente |
| Espacios y proyectos | CRUD, archivado, aislamiento, overview | Pruebas Rust incluidas; pendientes |
| Tareas y Kanban | CRUD, secuencia, drag/drop, orden, filtros | Pruebas Rust incluidas; pendientes |
| GitHub | REST, GraphQL Projects, caché, importación y actualización explícita | Conexión real pendiente |
| Sprints y ciclos | Planificación, asignación, progreso, burndown | SQL verificado; integración pendiente |
| Roadmap y versiones | Hitos ordenados, versión prevista, tareas | SQL verificado; integración pendiente |
| Documentación | Páginas jerárquicas, Markdown por bloques | SQL y sintaxis; ejecución pendiente |
| Estadísticas | Dashboard, distribución, velocidad | Pruebas Vitest incluidas; pendientes |
| Automatizaciones | Cambio de estado → prioridad | Pruebas Rust incluidas; pendientes |
| Colaboración opcional | Miembros locales, intercambio de copias | Pruebas Rust incluidas; pendientes |
| Distribución | Scripts DMG, NSIS, cargo-xwin | Compilación y firma pendientes |

## Antes de publicar

1. Resolver dependencias y conservar lockfiles en el entorno de destino. Validar MSRV y compatibilidad Monterey.
2. Ejecutar pruebas Rust/Vitest y pruebas manuales del recorrido en macOS Intel. Corregir cualquier fallo.
3. Compilar y probar Windows x64, macOS Apple Silicon y otras arquitecturas objetivo. Verificar WebView2 y distribución sin herramientas de desarrollo.
4. Probar GitHub con un repositorio de prueba, tokens de mínimo privilegio y GraphQL Projects. Validar límites y errores.
5. Auditar dependencias, seguridad, accesibilidad, rendimiento, firma y notarización.

## Ampliaciones no incluidas

OAuth Device Flow y almacenamiento persistente seguro de credenciales; sincronización incremental y bidireccional con resolución de conflictos; colaboración remota en vivo o fusión de espacios; reglas avanzadas; editor de bloques ricos; Gantt y dependencias; historial de alcance y métricas históricas; paginación de grandes conjuntos de datos locales; distribución firmada y actualizaciones. El listado de repositorios GitHub sí ofrece paginación progresiva. Estas funciones no deben anunciarse como disponibles en esta candidata.
