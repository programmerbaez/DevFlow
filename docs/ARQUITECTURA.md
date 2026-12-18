# Architecture

## Comportamiento implementado

El comando de Architecture carga la generación Wiki activa del proyecto; si no existe, solicita generarla primero. Construye y cachea un grafo estático identificado por proyecto, revisión y engine `static-tree-v1`. Los nodos son proyecto, directorios, archivos y símbolos; las aristas sólo representan pertenencia estructural. La salida Mermaid se deriva de ese grafo. No vuelve a analizar fuentes ni obtiene datos de servicios externos.

Imports y llamadas no se determinan y se enumeran como relaciones no disponibles. Símbolos/rutas provienen del análisis limitado de Wiki y no deben presentarse como grafo semántico completo.

## Proveedores, privacidad y licencia

| Proveedor | Situación documentada | Estado en DevFlow |
|---|---|---|
| Analizador local | Usa árbol Wiki persistido; funciona sobre la generación ya creada | Disponible sin petición de red |
| DeepWiki-Open | MIT; documentación de despliegue self-host Docker/Helm; no se identificó API pública/MCP estable documentada | No configurado/no disponible |
| GitDiagram | MIT; documenta MCP público hospedado y ruta `/owner/repo.md` | No configurado/no disponible: DevFlow no integra cliente MCP; soporte de repositorio privado no verificado |

La licencia MIT de proyectos externos no significa que sus servicios estén integrados. DevFlow no envía fuentes a dichos proveedores. Architecture reutiliza únicamente Wiki cacheada localmente.
