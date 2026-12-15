# Configuración de OAuth de GitHub

## Crear/configurar la GitHub App

En la configuración de GitHub App, habilita **Device Flow**. Registra la App y copia su Client ID; no se necesita un client secret en la aplicación. Configura permisos de repositorio y de cuenta estrictamente según los datos de lectura que se utilizarán. Autorizar la cuenta no instala la App: para repositorios privados, instala la App en la cuenta u organización y selecciona los repositorios permitidos. La organización puede requerir aprobación. Projects v2 puede necesitar permisos adicionales de Projects.

No habilites permisos de escritura para el alcance actual. Revisa las políticas y permisos vigentes de GitHub al registrar la App.

## Incluir el Client ID al compilar

Rust lee `DEVFLOW_GITHUB_CLIENT_ID` durante la compilación mediante `option_env!`. Es un Client ID público, no un secreto. La variable debe estar en el entorno del proceso que ejecuta el build; cambiarla después no modifica un binario ya compilado.

Desde la raíz del proyecto, ejemplo para iniciar Tauri en desarrollo:

```bash
DEVFLOW_GITHUB_CLIENT_ID="Iv1..." npm run dev
```

Build web:

```bash
npm run build:web
```

Este build no compila el backend Tauri ni habilita OAuth nativo por sí mismo.

Build de distribución macOS para la arquitectura nativa:

```bash
DEVFLOW_GITHUB_CLIENT_ID="Iv1..." bash scripts/build-macos.sh
```

Build macOS Intel explícito:

```bash
DEVFLOW_GITHUB_CLIENT_ID="Iv1..." npm run build -- --target x86_64-apple-darwin --bundles app,dmg
```

Build Windows x64 desde macOS:

```bash
DEVFLOW_GITHUB_CLIENT_ID="Iv1..." npm run build -- --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis
```

En Windows nativo, establece la variable en el mismo entorno de PowerShell antes de invocar `npm run build` o `scripts/build-windows.ps1`. No guardes credenciales de usuario ni tokens en variables de build, archivos versionados o logs.

## Renovación y almacenamiento de sesión

El flujo solicita el scope `offline_access`, que permite recibir refresh token cuando GitHub lo concede. La aplicación usa ese token para renovar credenciales expiradas. Al marcar recordar sesión, los datos de acceso/renovación se guardan en macOS Keychain o Windows Credential Manager; sin esa opción se mantienen solo en memoria. No se almacenan en SQLite ni se envían al frontend. Si el almacenamiento falla, la sesión no queda recordada. Desconectar quita la credencial local, pero no revoca el consentimiento en GitHub.

La implementación de integración y las opciones de build describen el estado del código; no implican que una App registrada, el flujo real o las APIs de Keychain/Credential Manager se hayan verificado. La conexión real y el comportamiento del almacén nativo no se han verificado en este entorno/plataformas destino.
