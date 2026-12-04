---
type: decision
status: accepted
date: 2026-12-04
project: tex
tags: [escritura, navegación, accesibilidad]
---

# DEC-044 — Editor con barra superior y paneles a demanda

La nota abre en el cuadro de escritura, sin estructura ni vista de fórmulas
activas en una instalación nueva. Se conserva la preferencia anterior si la
persona ya eligió mostrar la estructura. En pantallas amplias la estructura
y la vista previa se abren por separado. En pantallas estrechas la estructura
sigue siendo una pestaña y la vista de fórmulas aparece junto al bloque,
sin abandonar Escribir.

La barra permanece arriba, inspirada por el capítulo «Menus» de las
[Macintosh Human Interface Guidelines de Apple (1992)](https://www.vintageapple.org/inside_r/pdf/Human_Interface_Guidelines_1992.pdf#page=76).
Se conserva la ubicación predecible pero no se intercepta el cursor al tocar
el límite de la ventana: la página no controla el marco del navegador.
Archivo y Herramientas presentan acciones secundarias mediante controles
nativos que también se abren por toque o teclado. Exportar sigue abriendo su
propia paleta sobre el documento (DEC-043). La estructura y los gráficos
no cambian de formato.
