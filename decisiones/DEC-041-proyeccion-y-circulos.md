---
type: decision
status: accepted
date: 2026-12-02
project: tex
tags: [graficos, TikZ, PGFPlots]
---

# DEC-041 — Círculos y proyección cartesiana 3D

La ampliación de [DEC-040](DEC-040-graficos-tikz.md) conserva el estado
estructurado v11 y agrega tipos de plantilla; no reinterpreta ni cambia
el TeX de los tipos anteriores. No se ajusta la posición de otros bloques.

Un círculo es centro y radio, no una polilínea. Las coordenadas tienen la
misma escala física por eje en SVG y PGFPlots para que el encuadre no
convierta un círculo en una elipse.

La superficie se muestrea en una rejilla de hasta 25 × 25. Se guardan
expresión, límites y opciones, no coordenadas. Cada cuadrilátero se divide en
dos triángulos para SVG y PGFPlots; no se conectan ramas distintas ni celdas
fuera del dominio visible. No hay interpolación a través de cortes
detectados y esto no demuestra continuidad. La curva paramétrica comparte
su lista de segmentos entre ambos destinos.

La cámara es ortogonal y se expresa por azimut y elevación. Se evita
introducir un motor 3D o dependencias remotas; el PDF decide el aspecto
final. Las derivadas parciales del plano tangente las aporta la persona:
el editor calcula la altura y recorta el plano, no deduce sus derivadas.
SVG y PGFPlots dibujan el plano y el punto sobre la superficie para
facilitar su lectura incluso si parte del plano queda detrás.

Los gráficos siguen requiriendo autorización explícita de sus paquetes.
Las plantillas nuevas requieren una versión del editor que las conozca.
