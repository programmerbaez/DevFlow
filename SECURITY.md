# Seguridad

La candidata no ha recibido una auditoría profesional ni verificación de todas las dependencias. Antes de producir, resolver lockfiles y ejecutar herramientas como `cargo audit` y `npm audit` (si están disponibles); revisar manualmente permisos, CSP y dependencias. No actualizar dependencias indiscriminadamente sin verificar macOS 12.

## Medidas de diseño

- Capacidades de Tauri limitadas a la ventana local; sin comandos shell genéricos ni plugins de acceso amplio.
- Comandos IPC con listas permitidas de entidades/campos; SQL parametrizado, validaciones, claves foráneas y transacciones.
- GitHub: Device Flow en Rust, endpoints oficiales HTTPS fijos, TLS mediante rustls y redirecciones deshabilitadas. Tokens nunca se devuelven al frontend ni se guardan en SQLite/logs; la persistencia opcional utiliza Keychain/Credential Manager. La sincronización de repositorios no realiza escrituras.
- Markdown sin HTML crudo ni imágenes remotas activas; los enlaces se muestran como texto. Las operaciones de apertura externa usan programas del sistema y rutas generadas por la app o URL GitHub validada, sin intérprete shell.
- Copia preventiva antes de restaurar, comprobación de integridad, claves foráneas y estructura exacta. Importación JSON con límite, remapeo y transacción.

## Límites

La base, respaldos y exportaciones no están cifrados. Cualquier persona con acceso al perfil del sistema podría leerlos. Un proceso local malicioso podría acceder a memoria o datos. El aislamiento de workspaces es lógico, no una frontera de seguridad entre usuarios. No se implementa control de acceso multiusuario. No utilizar tokens con permisos de escritura innecesarios. No registrar secretos ni activar contenido externo dentro de una WebView privilegiada.

## Reportes

Cuando se publique el repositorio, utilizar un canal privado de avisos de seguridad administrado por el mantenedor. No publicar credenciales ni bases reales al informar fallos. Incluir versión, plataforma, pasos de reproducción y datos de prueba. No existe un correo o enlace oficial configurado en esta entrega.
