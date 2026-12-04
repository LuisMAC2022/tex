---
type: decision
status: accepted
date: 2026-12-03
project: tex
tags: [persistencia, documentos, prototipo]
---

# DEC-044 — Biblioteca local experimental, con adopción explícita

Abrir Mis documentos activa el nuevo almacenamiento. Antes de adoptarlo,
el flujo de recuperación anterior funciona como antes. La biblioteca toma
la sesión recuperable si no hay cambios en la nota abierta; si las dos
copias difieren, pide resolver la recuperación antes de elegir una. No
elimina los archivos de origen ni las claves de borrador antiguas como
parte de la adopción. La biblioteca no vuelve a escribir en esas claves.

Un registro contiene el identificador activo y los documentos con su
formato y borrador de editor. Guardar la nota que se deja y seleccionar
otra se hace mediante una sola escritura, de modo que si falla no cambia
la nota abierta. Se detecta una copia desactualizada en otra pestaña
comparando el registro que se leyó con el que se va a sustituir.
Los estados de formato desconocido se conservan sin abrirlos en edición.

Tras la adopción, el autoguardado actualiza el documento abierto y Versiones
solo muestra sus puntos de restauración. Descargar no crea un punto de
restauración; el recibo preexistente de Overleaf conserva su comportamiento.

Es el primer tramo del rediseño. No añade una cadena de migración del
formato de documento, historial con padres, movimientos entre documentos,
sincronización ni fusión. Los datos son locales al navegador.
