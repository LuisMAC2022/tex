---
type: decision
status: accepted
date: 2026-12-01
project: tex
tags: [tablas, bloques, LaTeX]
---

# DEC-039 — Tablas estructuradas

La tabla guarda filas, columnas y celdas editables. La estructura permite
mover filas, pegar una matriz y ajustar bordes y alineación sin analizar un
entorno LaTeX escrito a mano. Las celdas conservan el contenido literal
según [DEC-004](DEC-004-contenido-sin-escapar.md). El pie usa el título del
bloque y la etiqueta participa en las referencias cruzadas.

El estilo inicial usa booktabs porque distingue encabezado y cuerpo con
pocas reglas horizontales. La rejilla y la opción sin bordes cubren
las otras presentaciones del editor. La tabla activa booktabs solamente
si lo necesita al generar el documento.

Las celdas combinadas con `\multicolumn` o `\multirow` requieren un modelo
de ocupación y reglas de navegación y pegado propias. Una migración futura
puede convertir la cadena de cada celda en un objeto con `text` y `span`.
`longtable` cambia la paginación y los pies. Los anchos de columna añaden
unidades y decisiones de ajuste de texto. Quedan fuera de este diseño.
