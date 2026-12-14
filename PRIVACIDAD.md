# Privacidad

DevFlow está diseñado para almacenar localmente espacios de trabajo, proyectos, tareas, documentos, responsables, reglas, preferencias y actividad. No requiere cuenta, registro ni servicio remoto para usar las funciones locales. No incorpora telemetría propia ni publicidad.

La integración GitHub solo se activa por acción del usuario. Envía solicitudes HTTPS al API de GitHub para consultar los recursos seleccionados; puede incluir un token personal. El token se mantiene en memoria de Rust durante la sesión, se elimina al desconectar/cerrar y no se persiste. La caché de resultados permanece en SQLite, incluso al desconectar, hasta cambiar el repositorio o eliminar el proyecto. La consulta de Projects v2 es de sesión y no se guarda en la caché.

Los respaldos contienen la base completa, incluida la caché remota y datos privados. Los paquetes de espacio incluyen proyectos, tareas, documentos, responsables y reglas, pero no caché ni credenciales. Ambos formatos se guardan sin cifrado. El usuario decide si los comparte. Eliminar un registro local no revoca un token remoto ni borra copias anteriores. Los datos se rigen también por los permisos del sistema operativo y la política del proveedor GitHub cuando se utiliza esa integración.

No se implementa colaboración remota ni transferencias automáticas entre equipos. Las rutas externas se abren con acción explícita. No se cargan imágenes ni enlaces remotos activos desde la documentación Markdown.
