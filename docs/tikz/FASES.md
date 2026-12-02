# Fases y puertas de entrega

Cada fase debe ser desplegable, con commits pequeños y reversibles. El alcance autorizado de este dossier es preparar la implementación, no ejecutarla. P0/P1/P2 de prioridad se definen en REQUISITOS.

## F0 — Auditoría y contrato
- Confirmar HEAD y decisiones, esquema, tabla estructurada, exportación Overleaf, paquetes, pruebas y consumidores del estado.
- Ejecutar baseline npm test y check:js; registrar entorno, fallos previos y skips.
- Redactar decisión nueva de alcance (siguiente ID libre, no sobrescribir 038/039); cerrar campo graphic/options, schema, migración, política de autorización y modo seguro.
- Acordar fixtures y definición de terminado; registrar riesgos.
Puerta: decisión y contrato revisables, baseline reproducible, sin cambios funcionales.

## F1 — Soporte TikZ libre
- Añadir tipo y normalización, persistencia, diff, undo, plantillas y referencias. Integrar UI de edición básica.
- Extender gestor y plan para TikZ/PGFPlots, bibliotecas, requisitos manuales y autorización. Revisar slots nativos antes de enlaces.
- Generar figura válida en raíz y anidada; mapa de líneas; preflight; transporte exacto.
- Fixtures raw mínimo, etiquetas, sin caption, bloques anidados, varias figuras, dependencias faltantes, safe export, migración.
Puerta: R01–R07, R11–R13, R19–R20; PDF real cuando TeX esté disponible; salida previa exacta.

## F2 — MVP asistido 2D
- Registro de plantillas y parámetros; parser limitado, AST y evaluador/traductor.
- Funciones múltiples, áreas, tangente con pendiente explícita, vectores y geometría básica.
- SVG seguro local, estilos mínimos, límites, código copiable y conversión explícita a raw.
- Formularios compactos, teclado y móvil; usar paneles existentes. Guardar valores normalizados, no código derivado.
Puerta: todos los P0; casos matemáticos y PDF verificados; benchmark inicial de tareas.

## F3 — Composición paramétrica
- Objetos y relaciones (punto medio, intersecciones), orden topológico, validación de referencias y ciclos.
- Inspector, selección y edición de objetos, temas y plantillas reutilizables, undo/redo.
- Expandir comandos, autocompletado, menú radial estable y accesibilidad.
Puerta: R14–R15; pruebas de operaciones compuestas y navegación móvil.

## F4 — Matemáticas avanzadas
- Superficies 3D, curvas de nivel, campos vectoriales y planos tangentes.
- Proyección/malla local aproximada, perfiles de calidad y límites; datos numéricos autocontenidos.
- Medir tiempos de preview y compilación, documentar discrepancias.
Puerta: R16–R17; pruebas numéricas y de compilación por plantilla.

## F5 — Extensiones y optimización
- Priorizar diagramas de flujo/árboles, estadística y circuitos según uso real; no cargar paquetes no utilizados.
- Evaluar caché, muestreo adaptativo y render bajo demanda. Workers solo tras demostrar compatibilidad file://.
- No introducir externalización automática ni compilación propia sin decisión independiente.
Puerta: R18 y métricas finales comparadas con baseline.

## Registro de progreso
Actualizar este dossier o un registro de ejecución separado con: fase, commit, requisitos cubiertos, comandos/resultado, limitaciones, próximos pasos. No marcar entregado antes de satisfacer la puerta. No modificar main, no abrir PR ni hacer merge sin encargo correspondiente.
