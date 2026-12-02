---
type: decision
status: accepted
date: 2026-12-01
project: tex
tags: [Overleaf, exportación, proyectos]
---

# DEC-038 — Overleaf como transporte

La aplicación conserva la copia maestra según [DEC-021](DEC-021-aplicacion-copia-maestra.md).
Cada envío lleva dos archivos. El generador produce el archivo LaTeX completo
para compilar y el archivo `notas.json` lleva el estado editable del documento.
[DEC-003](DEC-003-sin-reimportacion.md) mantiene el LaTeX libre del estado de la
aplicación y descarta reconstruir el documento desde ese archivo.

El recibo permite identificar el texto exacto del envío. Las ediciones de
Overleaf se presentan para revisión. La persona lleva las correcciones a la
aplicación. Cuando cambian ambas copias, elige cuál conservar y se respalda la
otra. Una fusión automática requeriría una decisión posterior.

El formulario de Overleaf crea proyectos. Para actualizar un proyecto
vinculado, la persona sube los archivos generados. Git y GitHub Sync en
Overleaf requieren un plan de pago, y un puente Git desde el navegador exige
un servidor intermedio. Gist añadiría otro servicio y credenciales a un
traslado que ya se puede hacer con los dos archivos del proyecto.
