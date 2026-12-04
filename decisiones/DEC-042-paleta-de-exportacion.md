---
type: decision
status: accepted
date: 2026-12-03
project: tex
tags: [exportación, teclado, accesibilidad]
---

# DEC-042 — Paleta de exportación con atajos visibles

Resultado conserva la comprobación previa, el código consultable y el proyecto
vinculado. Los seis comandos ocupan un solo control en esa vista. La paleta
muestra los mismos botones que ejecutan las acciones; ni el buscador ni el
atajo replican la generación, las descargas o el envío. Las copias del proyecto
siguen en Versiones.

El ámbito `document` permite usar los atajos sin cambiar de vista. No se
solapa con ningún ámbito, porque un mismo evento puede llegar al campo y al
documento. Se reserva Alt+Mayús, no Ctrl+Alt (AltGr), conforme a
[DEC-009](DEC-009-registro-de-atajos.md). Las pistas de cada botón y la lista
de ayuda derivan del registro; no se necesita registrar usos. Los atajos
globales ceden ante diálogos modales y widgets de símbolos o radiales. No hay
conflictos con estas seis letras en las listas de atajos predeterminados de
[Chrome](https://support.google.com/chrome/answer/157179),
[Firefox](https://support.mozilla.org/en-US/kb/keyboard-shortcuts-perform-firefox-tasks-quickly)
o [Safari](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac).
El sistema o una extensión pueden interceptarlas antes que el editor.

La búsqueda, las flechas e Intro actúan dentro del diálogo. Se cierra antes de
ejecutar un comando para permitir que el manejador conserve la activación de
usuario y pueda enfocar otro control o diálogo. Con puntero táctil no se abre
el teclado hasta enfocar la búsqueda ni se dibujan pistas que resten espacio.

No se eleva la exclusividad a INVARIANTES.md: protege el ámbito `document` y
se comprueba en la prueba pura del registro, no es una regla de todos los
componentes del repositorio.

La ubicación del botón se ajustó después en [DEC-043](DEC-043-exportar-sin-cambiar-de-vista.md). El registro y el comportamiento de los comandos siguen vigentes.
