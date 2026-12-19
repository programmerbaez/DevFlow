# Architecture

## Comportamiento implementado

El comando de Architecture carga la generación Wiki activa del proyecto; si no existe, solicita generarla primero. Construye y cachea un grafo estático identificado por proyecto, revisión y engine `static-tree-v2`. Los nodos son proyecto, directorios, archivos y símbolos; las aristas sólo representan pertenencia estructural. La salida Mermaid se deriva de ese grafo. El grafo local no vuelve a analizar fuentes; la consulta externa es opcional y separada.

Imports y llamadas no se determinan y se enumeran como relaciones no disponibles. Símbolos/rutas provienen del análisis limitado de Wiki y no deben presentarse como grafo semántico completo.

## Proveedores, privacidad y licencia

| Proveedor | Situación documentada | Estado en DevFlow |
|---|---|---|
| Analizador local | Usa árbol Wiki persistido; funciona sobre la generación ya creada | Disponible sin petición de red |
| DeepWiki-Open | MIT; documentación de despliegue self-host Docker/Helm; no se identificó API pública/MCP estable documentada | No configurado/no disponible |
| GitDiagram | MIT; documenta MCP público hospedado y ruta `/owner/repo.md` | Disponible por MCP para diagramas públicos previamente generados, con consentimiento explícito; repositorios privados no admitidos |

La licencia MIT no garantiza un servicio gratuito sin cuotas. DevFlow no envía fuentes ni credenciales a los proveedores externos. GitDiagram recibe únicamente el identificador público después de verificar el nombre y el ID en GitHub; resultados antiguos sin identidad verificada se ocultan hasta volver a consultar. La vista interactiva acepta un subconjunto seguro de flowcharts, nunca ejecuta HTML o Mermaid de terceros. Otros formatos conservan el código original. Véase ESTABILIZACION.md.
