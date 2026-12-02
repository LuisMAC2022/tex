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

## F2: plantillas 2D

Funciones múltiples, área respecto del eje x, tangente con pendiente indicada,
vectores y polígono. Un AST acotado se evalúa en radianes. El SVG y PGFPlots
consumen las mismas coordenadas, con un máximo de 161 muestras por dominio
de curva y detección de cortes. El muestreo no demuestra continuidad.
El modelo estructurado viaja en notas.json y la conversión a libre se
confirma y deshace. El PDF verifica las cinco plantillas, incluida la
compatibilidad de flechas con Babel español.

Medición de cálculo y construcción de SVG en Chromium local: seis escenas
(una curva, dos curvas, área, tangente, vectores, triángulo), 10 repeticiones
de calentamiento y 30 medidas por escena. p95 entre 0,2 y 1,2 ms en portátil y
perfil móvil emulado. No incluye el debounce del editor, el pintado ni el
tiempo humano. A 320 px, la página de edición midió 320 px de ancho.
No se midió productividad de usuarios, Gboard real ni la recepción en la
cuenta real de Overleaf; el recibo y el transporte se probaron localmente.

F3–F5 (composición paramétrica, 3D y extensiones) quedan fuera del MVP.

Verificación final: 460 pruebas aprobadas, sin omisiones, con Chromium y
pdfLaTeX en el entorno local; `check-site.mjs` y `npm run check:js` verdes.
Se repitieron las pruebas de interfaz de gráficos y documentación después
del último ajuste de salida de un borrador 2D incompleto.

## Ampliación: círculos y gráficos cartesianos 3D

Se añadieron círculos exactos en ambos destinos, superficies configurables
por cámara, resolución y paleta, planos tangentes con parciales explícitas
y curvas paramétricas. Los datos nuevos siguen el flujo de edición y
exportación existente. La [guía breve](GUIA.md) incluye ejemplos y un
ejercicio para extender el registro de plantillas.

Se inspeccionó el PDF de una muestra con círculos rellenos, superficie de
25 × 25 con plano y hélice. También hay casos automatizados para cortes,
malla, referencias y restauración de controles en móvil. La vista 3D es
aproximada; no se comprobó Overleaf conectado ni un teléfono físico.

Verificación local: 467 pruebas aprobadas, sin omisiones, con Chromium
y pdfLaTeX; validación estructural y comprobación de sintaxis aprobadas.
La salida predeterminada de las cinco plantillas anteriores conserva sus
bytes al compararla con la revisión anterior.
