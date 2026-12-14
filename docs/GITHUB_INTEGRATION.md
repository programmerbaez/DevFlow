# GitHub — integración de la candidata

## Diseño

REST API de lectura (`https://api.github.com`) para `/user`, `/user/repos` y datos de `/repos/{owner}/{repo}`. La sesión usa un token personal proporcionado por el usuario, no OAuth incrustado. Los repositorios públicos pueden consultarse anónimamente. Rust valida los segmentos de repositorio, utiliza TLS y deshabilita redirecciones. El token no sale del cliente excepto como cabecera de autorización enviada al API.

Cada consulta lee hasta tres páginas de 100 registros por categoría; `github_repos` lee hasta cinco. El comando retorna advertencias por categoría y señala truncamiento. Una categoría que falla no elimina la caché existente. Cambiar el repositorio limpia la caché del proyecto. La consulta es manual y completa dentro del límite, no una sincronización incremental.

Issues excluye elementos que en REST representen pull requests. La caché almacena título, estado, URL, cuerpo e identificador remoto compuesto. La importación local es idempotente por proyecto/identificador. La actualización explícita reemplaza título y descripción, y ajusta el cierre/reapertura; conserva etiquetas, estimación, responsable, ciclo e hito. Las reglas locales pueden modificar la prioridad. No se escribe en GitHub.

GitHub Projects v2 usa GraphQL con variables, propietario usuario/organización, número y paginación de hasta 300 elementos. Agrupa por el campo `Status` cuando existe. No guarda el tablero remoto ni lo modifica.

## Permisos

Utilizar token de mínimo privilegio y solo lectura para los repositorios y recursos seleccionados. La consulta de repositorios privados requiere permisos de esos repositorios. Actions y Projects pueden requerir permisos específicos y aprobación de una organización. No utilizar un token de escritura para el alcance actual. Las políticas de GitHub pueden variar.

Referencias oficiales:
- https://docs.github.com/en/rest
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects
- https://docs.github.com/en/graphql/reference/projects

## Verificación pendiente

La API no se ha consultado con credenciales reales en esta entrega. Probar con repositorios de prueba, token de lectura y tablero Projects v2: conexión/desconexión, 401/403/404/429, repositorios privados, paginación, issues repetidos, cambio de repo, fallo parcial, actualización de tarea. Verificar que nunca se envían escrituras ni tokens a otros hosts.
