# Arquitectura

```text
DevFlow/
├── src/
│   ├── app/                 # Shell, rutas, inicialización y contexto global
│   ├── components/ui/       # Componentes reutilizables compatibles con shadcn
│   ├── features/product/    # Vistas, formularios, modelos, Markdown, GitHub, ajustes
│   ├── lib/                 # IPC de diagnóstico y utilidades
│   ├── styles/              # Estilos y temas
│   └── main.tsx
├── src-tauri/
│   ├── migrations/          # 001 (base), 002 (productividad), 003 (tableros y GitHub)
│   ├── src/
│   │   ├── database/        # Conexión mutex, WAL, migraciones y recuperación
│   │   ├── domain/          # Modelos y validaciones de dominio
│   │   ├── repositories/    # Operaciones del núcleo inicial
│   │   ├── services/        # Servicios del núcleo inicial y diagnóstico
│   │   ├── commands/        # Comandos IPC permitidos
│   │   ├── product.rs       # CRUD transaccional, reglas, importación y respaldos
│   │   ├── github.rs        # REST / GraphQL, sesión en memoria y caché
│   │   └── errors.rs        # Errores estructurados
│   ├── tests/               # Pruebas de integración Rust
│   ├── capabilities/        # Permisos limitados de ventana
│   └── tauri.conf.json
├── scripts/                 # Diagnóstico, compilación macOS y Windows
├── tests/                   # Pruebas SQL independientes de Rust
└── docs/                    # Decisiones, verificación y operación
```

La UI invoca comandos Tauri por `features/product/model.ts`. `Context` comparte instantáneas y selección; `App.tsx` coordina navegación y mutaciones. El workspace contextual usa `/projects/:projectId/{overview,board,commits,cycles,roadmap,documents,settings}`, valida el proyecto contra el espacio de trabajo activo y recuerda la última ruta. `Editor.tsx` presenta formularios validados también por Rust y los commits vinculados a tareas. `Views.tsx` muestra dashboard, proyectos, tareas, columnas dinámicas por proyecto, ciclos, hitos, documentación, analytics, búsqueda y panel/historial de commits. `Settings.tsx` contiene preferencias, intercambio, reglas y sincronización GitHub. `MarkdownEditor.tsx` conserva el contenido como Markdown y bloquea HTML, imágenes y enlaces remotos activos en la vista previa.

SQLite es fuente de verdad. La migración 003 respalda la base de datos antes de aplicar el cambio y conserva tareas al asignarlas a columnas por proyecto. `product.rs` contiene las operaciones de la candidata; su separación posterior en submódulos CRUD, respaldos e intercambio es una mejora de mantenimiento recomendada. Las operaciones críticas son transaccionales. GitHub utiliza un cliente HTTP con destino fijo y sin redirecciones. La app no contiene servidor remoto.
