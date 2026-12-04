---
type: decision
status: accepted
date: 2026-12-03
project: tex
tags: [exportación, navegación, accesibilidad]
---

# DEC-043 — Exportar no cambia de vista

La primera paleta requería entrar en Resultado y abrir otro control. «Exportar»
es ahora un botón, no una pestaña. Abre el diálogo junto al botón de la barra
también mientras se edita un bloque. No selecciona un panel ni genera el
documento automáticamente. Escape o un clic fuera cierran el diálogo sin
ejecutar nada. Se conserva el flujo de validación si falta el título.

El portátil mantiene la antigua vista con el nombre «Resultado» para consultar
el código y sus avisos, el proyecto vinculado y las copias. No se modifican el
vínculo, la exportación de proyectos ni el historial de versiones. Los destinos
de esas secciones en teléfono tampoco cambian. La paleta mantiene los seis
comandos y el registro de [DEC-042](DEC-042-paleta-de-exportacion.md).
