# Privacidad

Formyx (antes DevFlow) está diseñado para almacenar localmente espacios de trabajo, proyectos, tareas, documentos, responsables, reglas, preferencias y actividad. No requiere cuenta, registro ni servicio remoto para usar las funciones locales. No incorpora telemetría propia ni publicidad.

La integración GitHub solo se activa por acción del usuario. Device Flow abre la verificación en el navegador predeterminado y consulta GitHub mediante HTTPS. Una sesión recordada se guarda únicamente en Keychain (macOS) o Credential Manager (Windows); si el almacén falla, la conexión es temporal en memoria. Desconectar elimina la sesión local, no revoca automáticamente el acceso en GitHub. La caché permanece en SQLite al desconectar. La autorización no equivale a instalar la App ni a seleccionar repositorios.

Los respaldos contienen la base completa, incluida la caché remota y datos privados. Los paquetes de espacio incluyen proyectos, tareas, documentos, responsables y reglas, pero no caché ni credenciales. Ambos formatos se guardan sin cifrado. El usuario decide si los comparte. Eliminar un registro local no revoca un token remoto ni borra copias anteriores. Los datos se rigen también por los permisos del sistema operativo y la política del proveedor GitHub cuando se utiliza esa integración.

No se implementa colaboración remota ni transferencias automáticas entre equipos. Las rutas externas se abren con acción explícita. No se cargan imágenes ni enlaces remotos activos desde la documentación Markdown.
