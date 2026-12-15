# GitHub — integración de la candidata

## Diseño

REST API de lectura (`https://api.github.com`) para `/user`, `/user/repos` y datos de `/repos/{owner}/{repo}`. La sesión usa un token personal proporcionado por el usuario, no OAuth incrustado. Los repositorios públicos pueden consultarse anónimamente. Rust valida los segmentos de repositorio, utiliza TLS y deshabilita redirecciones. El token no sale del cliente excepto como cabecera de autorización enviada al API.

Cada consulta lee hasta tres páginas de 100 registros por categoría; `github_repos` lee hasta cinco. El comando retorna advertencias por categoría y señala truncamiento. Una categoría que falla no elimina la caché existente. Cambiar el repositorio limpia la caché del proyecto. La consulta es manual y completa dentro del límite, no una sincronización incremental.

Issues excluye elementos que en REST representen pull requests. La caché almacena título, estado, URL, cuerpo e identificador remoto compuesto. La importación local es idempotente por proyecto/identificador. La actualización explícita reemplaza título y descripción, y ajusta el cierre/reapertura; conserva etiquetas, estimación, responsable, ciclo e hito. Las reglas locales pueden modificar la prioridad. No se escribe en GitHub.

GitHub Projects v2 usa GraphQL con variables, propietario usuario/organización, número y paginación de hasta 300 elementos. Agrupa por el campo `Status` cuando existe. No guarda el tablero remoto ni lo modifica.

## Commits de proyecto

Cada proyecto mantiene commits en caché SQLite por proyecto, SHA completo y repositorio. El panel del tablero permite sincronizar manualmente, consultar ramas disponibles en caché, buscar por mensaje/SHA/autor, filtrar por autor/fecha y mostrar vínculos existentes. La pestaña contextual `Commits` reutiliza el historial cacheado. El panel recuerda abierto/cerrado y ancho mediante ajustes locales por proyecto. Si no hay conexión, las entradas cacheadas continúan disponibles; la sincronización automática periódica está desactivada.

Arrastrar un commit a una tarjeta solo crea una asociación documental en SQLite. `link_task_commit` valida el ámbito del proyecto y la unicidad; desvincular elimina únicamente la relación local. La sincronización no modifica el repositorio y no cambia el estado de las tarjetas. El detalle remoto se solicita bajo demanda.

Las operaciones de sincronización usan el repositorio/rama seleccionados y paginación manual. El panel muestra la fecha de última sincronización guardada por el repositorio; no afirma que la caché esté actualizada hasta completar una sincronización.

## Permisos

Utilizar token de mínimo privilegio y solo lectura para los repositorios y recursos seleccionados. La consulta de repositorios privados requiere permisos de esos repositorios. Actions y Projects pueden requerir permisos específicos y aprobación de una organización. No utilizar un token de escritura para el alcance actual. Las políticas de GitHub pueden variar.

Referencias oficiales:
- https://docs.github.com/en/rest
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects
- https://docs.github.com/en/graphql/reference/projects

## Verificación pendiente

No se ha validado la interacción de la UI en una ejecución nativa ni se ha probado aquí con credenciales reales. En equipo destino, probar con repositorios de prueba: conexión/desconexión, 401/403/404/429, privados, paginación, cambio de repositorio/rama, fallo parcial, offline, asociación commit-tarjeta, duplicados y unlink. Verificar que no se envían escrituras ni tokens a otros hosts.
