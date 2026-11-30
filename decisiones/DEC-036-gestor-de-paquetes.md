---
type: decision
status: accepted
date: 2026-11-30
project: tex
tags: [latex, paquetes, exportación]
---

# DEC-036 — Gestor local de paquetes LaTeX

Los documentos pueden declarar paquetes con opciones validadas. El núcleo y la
activación por contenido de natbib e hyperref siguen las mismas reglas de
exportación. Los paquetes de usuario pueden cargarse antes o después de
hyperref. cleveref va al final. La tabla de nativos alimenta el preámbulo y los controles. El
selector con búsqueda está acotado a paquetes y se abre desde Exportar o
desde «Ir a…».

El borrador v8 distingue los paquetes del documento de los favoritos, los
predeterminados y la biblioteca personal. Los documentos anteriores conservan
su salida. Las declaraciones válidas del prototipo v7 se migran cuando su
paquete está admitido. El compilador asumido es pdfLaTeX.

El .tex autocontenido es un único archivo. Los estilos propios se incrustan
con filecontents* y overwrite. Los paquetes por nombre deben estar instalados
en la distribución al compilar. El modo seguro incluye el núcleo y los
condicionales con sus opciones estándar.

El catálogo de nombres .sty procede de TeX Live y se distribuye con el sitio.
El registro de compilación se analiza en el navegador. TikZ, los perfiles de
motor y el envío directo a Overleaf requieren decisiones de alcance propias.
