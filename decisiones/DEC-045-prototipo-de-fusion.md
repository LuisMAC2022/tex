---
type: decision
status: accepted
date: 2026-12-03
project: tex
tags: [versiones, fusión, prototipo]
---

# DEC-045 — Ensayo de fusión separado del documento activo

Esta rama prueba una fusión de tres estados de un mismo documento. La persona
elige la base común; el identificador comprueba la identidad, no el parentesco.
Se comparan los bloques por ID. Separar la estructura del contenido permite
conservar un movimiento y una corrección hechos en copias distintas. Si las
dos estructuras divergen, o una elimina un bloque que la otra edita o mueve,
el prototipo pide elegir una estructura completa. No intenta adivinar el orden
de movimientos concurrentes. Los datos de tablas, gráficos, listas y los
ajustes complejos se resuelven como unidades, no por celda ni por línea.

No se aplica automáticamente al editor. El resultado es un proyecto portátil
con la base y ambos estados de entrada como versiones manuales. No combina los
historiales completos. Tampoco crea un recibo nuevo, cambia el flujo de Overleaf
ni acepta archivos `.tex` como entrada. El vínculo del estado local se conserva.

La propuesta sigue [DEC-024](DEC-024-identidad-de-bloques.md) y usa la
validación del formato de [DEC-025](DEC-025-versiones-y-proyecto.md).
