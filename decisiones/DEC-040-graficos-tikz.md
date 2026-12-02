---
type: decision
status: accepted
date: 2026-12-02
project: tex
tags: [graficos, TikZ, LaTeX]
---

# DEC-040 — Gráficos TikZ

El MVP acaba en F2 del [dossier](../docs/tikz/README.md). No se compila ni se
interpreta TeX en el navegador. pdfLaTeX y Overleaf siguen siendo la referencia.
No se incorpora externalización, shell-escape, 3D ni un editor vectorial general.

El borrador sube a v11 para que una versión anterior no confunda un gráfico
asistido con un bloque vacío. No se transforman los bloques v1–v10. El tipo
`graphic` es una hoja con prefijo `fig`, y guarda `graphic.schema = 1`.
En modo libre, `content` conserva el fragmento literal con un entorno completo
`tikzpicture`; no guarda preámbulo. En modo asistido, `content` queda vacío y
se guardan solo plantilla y parámetros editables. No se intenta reconstruir el
modelo a partir del TeX. Las copias usan la normalización y el historial del
árbol; las etiquetas duplicadas se limpian como en las imágenes.

La disposición y bibliotecas declaradas pertenecen al gráfico. TikZ y PGFPlots
siguen siendo paquetes del catálogo existente, no se cambian sus entradas CTAN
ni se activan por detectar texto. El gestor autoriza el paquete por separado.
La lista permitida de bibliotecas no incluye externalización. El plan emite
cada biblioteca una vez después de los paquetes, conserva el orden de enlaces,
y el modo seguro bloquea los gráficos que no podría compilar. Fuera de la
raíz, una figura dentro de un teorema/lista no flota. Los gráficos cuentan
con las imágenes en la misma secuencia y comparten sus etiquetas.

El SVG asistido y PGFPlots usan la misma geometría numérica acotada; no hay
evaluación de código de usuario. Indicamos que la vista previa es aproximada.
La conversión a libre es explícita, con confirmación y una entrada del
historial. Los formatos de recibo y transporte se conservan.


Al compilar las flechas de PGFPlots con Babel español, el signo activo
`>` rompe el eje. El plan de gráficos añade la
[biblioteca integrada babel de TikZ](https://tikz.dev/library-babel) al
usar un gráfico y después de autorizar TikZ. No altera las abreviaturas
fuera del dibujo ni los documentos sin gráficos.
