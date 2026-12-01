---
type: decision
status: accepted
date: 2026-11-30
project: tex
tags: [estructura, edición, teclado]
---

# DEC-037 — Acciones de tarjeta y edición durante cambios de estructura

Editar y, en contenedores, Añadir dentro quedan junto a un único control Acciones.
Duplicar controles para las operaciones ocasionales obligaba a recorrer dos
listas distintas según el dispositivo. La pulsación larga, Intro y el control
abren el mismo menú. Un submenú conserva las ocho posiciones de DEC-032.

La identidad de DEC-024 permite conservar el campo, su selección y su historial
nativo mientras cambia la ruta. Tras mover o deshacer, una edición abierta
recupera el foco y sigue al mismo id. Si desaparece ese bloque, se anuncia la
cancelación y el foco vuelve a Añadir bloque. Sin edición abierta, Mover y su
deshacer enfocan Editar en la tarjeta recuperada. Los atajos para mover entre
hermanos, anidar o sacar devuelven el foco a Acciones para poder repetirlos.

Se sustituye la cancelación sistemática de DEC-014. Su diálogo de destino y
posición se conserva. Esta regla amplía DEC-032 y conserva la edición nativa
de DEC-016.
