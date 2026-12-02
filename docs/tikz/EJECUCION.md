# Registro de ejecución

## F0: contrato

Base auditada: `9995bc8`, con tablas estructuradas (v10), gestor de paquetes y
transporte de Overleaf. Contrato: [DEC-040](../../decisiones/DEC-040-graficos-tikz.md).
En Chromium local, la línea base dio 436 pruebas aprobadas, 9 fallos al
inicializar pdfLaTeX y 1 omisión de TeX. La falta de formato, Babel español y
mapas de fuentes se resolvió en un árbol TeX de prueba, fuera del repositorio.

## F1: TikZ libre

Alta y edición en escritorio y móvil, literales y bibliotecas en el modelo,
migración, etiquetas compartidas con imágenes, floats y mapa de líneas.
El preflight bloquea dependencias faltantes; el modo seguro no descarta figuras
silenciosamente. El ejemplo anterior conserva exactamente sus bytes.

Verificación: 453 pruebas aprobadas, ninguna omitida, en Chromium y pdfLaTeX
locales; validación estructural y `npm run check:js` aprobadas. Los casos PDF
verifican figuras en raíz y anidadas, y números de referencias. F1 cerrada.
