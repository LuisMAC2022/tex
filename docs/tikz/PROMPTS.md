# Prompts de ejecución para agentes

Usar un prompt por fase. Todos heredan el bloque común siguiente. Trabajar en dot/tikz; si el entorno usa una rama de trabajo derivada, conservar la base y reportar su nombre. No hacer push forzado ni merge a main.

## Bloque común
> Eres responsable de implementar el subsistema gráfico de Notas LaTeX en LuisMAC2022/tex. Lee INVARIANTES.md, PROTOCOLO.md y docs/tikz/{README,CONTEXTO,ARQUITECTURA,REQUISITOS,FASES,VALIDACION}.md. Comprueba HEAD y los archivos reales; los contratos propuestos pueden necesitar ajuste justificado. Respeta decisiones aceptadas, scripts clásicos, offline/file://, cero dependencias npm, app.js bajo presupuesto, contenido literal, salida determinista y Overleaf como transporte. No amplíes el alcance de la fase. Antes de tocar un archivo lee sus bloques @decision. Ejecuta pruebas relevantes y la suite completa; reporta comandos, fallos y skips reales. Actualiza guías y README cuando corresponda, regenera derivados y revisa anclas según PROTOCOLO. No inventes resultados. Entrega commits pequeños y un resumen con requisitos, evidencia, riesgos y trabajo pendiente.

## P0 — Diseño definitivo
> Ejecuta F0. Audita el contrato actual, consumidores del bloque estructurado table, transporte Overleaf, gestor de paquetes, slots, migración e interfaz. Ejecuta baseline. Escribe una decisión de alcance con siguiente ID disponible, sin sobrescribir decisiones existentes. Resuelve fuente de verdad de graphic/raw, schema y estrategia de migración, autorización de dependencias, safe mode, floats y límites de preview. Define fixtures y APIs mínimas. No implementes código funcional. Devuelve un plan de commits para F1 y riesgos concretos.

## P1 — Bloque nativo y exportación
> Ejecuta F1 únicamente tras cerrar F0. Implementa bloque gráfico raw de extremo a extremo usando el patrón de tabla estructurada cuando proceda. Integra normalización, copias, snapshots, etiquetas, UI y el gestor de paquetes sin activación silenciosa. Implementa emisión de entornos, dependencias deduplicadas, manejo explícito de safe mode y mapa de líneas. Mantén el TeX previo byte a byte, el transporte notas.json y el recibo. Añade fixtures y pruebas unitarias, UI y pdfLaTeX. No implementes parser, SVG ni catálogo asistido aún. Verifica puerta F1.

## P2 — Plantillas matemáticas
> Ejecuta F2. Crea registro mínimo de plantillas 2D y controles con valores iniciales útiles. Implementa parser AST seguro, evaluación local y traducción PGF/tabla de coordenadas consistente; documenta radianes, log, precedencia y discontinuidades. Implementa SVG seguro y limitado; no interpretes raw. Incluye funciones múltiples, área bajo curva, tangente con pendiente explícita, vectores y geometría básica. Permite copiar código y convertir a raw de forma explícita con historial. Prueba dominios, polos, errores, estilos, teclado, móvil, persistencia y compilación real. Mide tareas representativas, sin afirmar mejoras no medidas. Detente al cerrar MVP.

## P3 — Composición y productividad
> Ejecuta F3 si MVP aprobado. Introduce objetos con IDs locales y dependencias acíclicas, inspector y estilos semánticos. Reutiliza historial y plantillas. Añade comandos y sugerencias contextuales en registros existentes; comprueba colisiones, posiciones radiales, foco, touch y borradores. Evita un editor generalista. Prueba relaciones, duplicación y eliminación referenciada.

## P4 — Matemáticas avanzadas
> Ejecuta F4 si F3 cerrada. Añade superficies, campos vectoriales, curvas de nivel y planos tangentes con representación local aproximada y exportación PGFPlots. Limita resolución, evalúa costes de CPU y memoria, comprueba radianes/proyecciones/dominios y pruebas PDF. Integra datos autocontenidos y perfiles de calidad. No añadas compilador WASM, servidor o shell-escape.

## P5 — Extensiones
> Ejecuta F5 solo con evidencia de demanda y F4 estable. Prioriza diagramas/estadística/circuitos, una extensión por incremento. Valida dependencias y compatibilidad de pdfLaTeX. Mide rendimiento, reduce código manual y documenta tradeoffs. No añadas bibliotecas masivas ni dependencias de ejecución remotas.

## PR — Revisión independiente
> Revisa el diff de la fase contra su base, requisitos y puertas. Busca pérdidas de estado al clonar/importar, inconsistencias raw/structured, paquetes repetidos, slots incorrectos, TeX injection en campos estructurados, XSS en SVG, ejecución de expresiones, regresiones de móvil y safe mode, no determinismo, cambios en ejemplos antiguos y fallos del transporte Overleaf. Ejecuta pruebas disponibles y distingue skips. Devuelve hallazgos por severidad con archivo/línea, reproducción, propuesta mínima y veredicto de puerta. No modifiques código durante la revisión salvo petición expresa.
