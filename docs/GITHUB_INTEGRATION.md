# Integración con GitHub

## Autorización y acceso

La aplicación implementa OAuth Device Flow para una GitHub App. **Continuar con GitHub** solicita un código y abre `https://github.com/login/device`; el usuario completa la autorización en GitHub mientras DevFlow consulta el resultado. El flujo requiere Device Flow habilitado en la App y `DEVFLOW_GITHUB_CLIENT_ID` en la compilación. También existe conexión mediante token introducido por el usuario.

Autorizar la cuenta no instala la GitHub App ni concede acceso por sí solo a todos los repositorios privados. La instalación en una cuenta u organización y la selección de repositorios son pasos distintos; los permisos de instalación determinan qué recursos puede consultar la App. Repositorios públicos pueden consultarse sin autenticar. Para privados se necesita acceso autorizado a esos repositorios. Projects v2 puede requerir permisos de Projects y aprobación de la organización. Mantén permisos mínimos y de solo lectura.

El Device Flow solicita `offline_access` para credenciales renovables. La sesión no se devuelve al frontend ni se guarda en SQLite o logs. Al elegir recordar sesión, Rust guarda las credenciales en el almacén del sistema (Keychain en macOS, Credential Manager en Windows); si no se recuerda, quedan en memoria. Los tokens se envían como autorización únicamente a endpoints HTTPS de GitHub. La renovación usa el refresh token y el Client ID compilado. Desconectar elimina credenciales locales; no revoca la autorización en GitHub.

## Datos, sincronización y caché

La integración es de lectura remota y se activa por acciones del usuario. REST consulta perfil, repositorios y recursos; Projects v2 usa GraphQL. REST conserva hasta tres páginas de 100 elementos por categoría y cinco para repositorios; Projects consulta hasta 300 elementos. La sesión enumera hasta 500 repositorios. La paginación es acotada, no una sincronización incremental.

Issues, pull requests, commits, ramas, releases, milestones, ejecuciones de Actions y datos de Projects se mantienen en caché SQLite según las funciones disponibles. Los issues importados se convierten en tareas locales; una actualización explícita puede actualizar título, descripción y estado, preservando otros campos locales. Los commits pueden vincularse o desvincularse localmente. No hay push ni escrituras remotas.

La sincronización es manual. Si falla una categoría, se conserva su caché anterior; cambiar el repositorio vinculado puede limpiar la caché asociada. Los datos cacheados siguen disponibles offline, pero no se garantiza que estén actualizados hasta completar una sincronización. La caché persiste al desconectar.

## Seguridad y verificación

Rust valida valores del repositorio, usa TLS y deshabilita redirecciones. No hay webhooks, sincronización periódica, escrituras remotas ni resolución bidireccional de conflictos. La autorización de cuenta y el acceso de una instalación son conceptos independientes.

Referencias: https://docs.github.com/en/rest · https://docs.github.com/en/graphql/reference/projects · https://docs.github.com/en/apps/creating-github-apps

La conexión real con una GitHub App registrada y el almacén nativo de credenciales no se han verificado en cada plataforma destino. Véase `docs/GITHUB_OAUTH_SETUP.md`.
