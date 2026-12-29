# Cómo obtener un PDF en GitHub Pages sin enviar los apuntes

**Propuesta para discusión · 29 de diciembre de 2026**

## Decisión pendiente

¿Aceptamos que la primera versión compile un conjunto declarado de paquetes y permita descargar el fuente cuando falte alguno? Recomiendo que sí. La primera meta sería obtener el PDF de `examples/calculo-3.tex` en el teléfono, sin cuenta, con la red desconectada después de preparar el sitio. El usuario debe poder seguir editando aunque el compilador falle.

El editor ya genera LaTeX. La pieza que falta es ejecutar TeX con las macros de LaTeX, los paquetes, los patrones de separación silábica, los mapas y las fuentes que pide cada documento. KaTeX resuelve la vista previa de expresiones. No determina los saltos de página ni resuelve las referencias del documento completo.

## Qué funciona hoy

El flujo `.github/workflows/pages.yml` prueba y publica los archivos versionados al integrar en main. Con ese mecanismo se pueden distribuir también archivos binarios estáticos. El flujo de pruebas de ramas usa TeX Live en Linux. Podemos aprovecharlo como referencia sin enviarle documentos privados durante el uso de la aplicación.

En esta rama, INV-016 protege la descarga local y la INV-017 exige que la descarga normal reproduzca los bytes UTF-8 recién generados. Ambas descargas se registran en `bindDocumentOutput`, independientemente del transporte. La integración existente sigue disponible para proyectos anteriores. La aplicación y su JSON conservan la copia editable. El PDF y el fuente se pueden regenerar.

**INV-006 se conserva íntegra.** El sitio debe seguir abriendo desde una carpeta local, sin red y sin dependencias declaradas en package.json. INV-004 exige scripts clásicos e INV-007 rutas relativas, incluso al publicar bajo `/tex/`. La prueba actual de INV-006 revisa HTML, CSS y dependencias. Hay que cubrir también las peticiones que pueda iniciar un motor en ejecución.

## Alternativas

| Enfoque | Qué resuelve | Qué debemos comprobar |
| --- | --- | --- |
| pdfTeX en WebAssembly con interfaz JavaScript | Reutiliza la composición de TeX y el generador actual. Es mi primera opción. | Tamaño de los recursos, licencia, memoria móvil y eliminación de consultas externas. |
| Escribir un motor en JavaScript | Permite definir un subconjunto propio. | Habría que implementar expansión de macros, agrupación, registros, cajas, espaciado, cortes de línea y página, matemáticas, fuentes y PDF. Cada paquete añadiría casos de compatibilidad. |
| Imprimir HTML con KaTeX | Permite una copia rápida para lectura. | La paginación, TikZ y las referencias pueden diferir. Presentarla como impresión de la vista previa. |
| Compilar en Actions o en una API | Sirve para contrastar resultados durante el desarrollo. | Como función del editor requiere red y transferir los apuntes. Queda fuera del diseño con INV-006. |

Solo emprendería el motor propio si decidimos limitar el lenguaje admitido y mantener esa especificación. El usuario ya puede introducir LaTeX libre. Un intérprete parcial podría entregar un PDF aparentemente válido con una fórmula equivocada.

## Primer experimento reproducible

1. **Medir el conjunto mínimo.** Compilar dos veces el ejemplo con pdfLaTeX de una versión fija de TeX Live. Guardar el registro y extraer de los archivos .fls todos los recursos leídos. Incluir el formato correspondiente al motor, español de Babel, T1, AMS, graphicx y las fuentes efectivamente usadas. Usar este inventario como punto de partida, pues otro motor puede pedir archivos distintos.
2. **Probar un motor aislado.** Evaluar el puerto pdfTeX de SwiftLaTeX en una página de diagnóstico. Su distribución consulta servidores para resolver archivos. Sustituir esa búsqueda por un índice local de rutas y bytes. Ante un recurso ausente, devolver su nombre y detenerse. Probar esto antes de diseñar el visor. Registrar versión, procedencia, licencias y procedimiento de reconstrucción del motor y de cada conjunto de recursos antes de redistribuirlos.
3. **Resolver el doble clic.** Servir el mismo conjunto desde Pages y desde una carpeta descargada. Para evitar que file:// dependa de fetch o de un worker cargado por URL local, ensayar scripts clásicos relativos con bytes empaquetados y un worker construido desde Blob. Medir el coste de decodificar y duplicar memoria. Si se usa Base64, el tamaño sin comprimir crece aproximadamente un tercio. No cargar esos recursos hasta pedir el PDF.
4. **Medir por separado la primera visita y el uso sin conexión.** Abrir Pages por primera vez requiere conectividad. Para volver a abrirlo sin red, guardar el conjunto completo y versionado con un service worker en el ámbito del proyecto. Confirmar la disponibilidad solo al terminar. La carpeta local debe funcionar sin ese mecanismo. Comprobar que una actualización incompleta no mezcle versiones y que la pérdida de caché se comunique.
5. **Comparar salidas.** Verificar páginas, texto extraído, acentos copiables, fórmulas, etiquetas y fuentes frente al PDF de referencia. Comparar páginas renderizadas para encontrar recortes o símbolos omitidos. INV-017 se aplica al .tex. Los metadatos del PDF pueden variar.

## Integración propuesta

El comando **Compilar PDF** pedirá a la misma función de preparación que usa la descarga una instantánea del documento. Usará el texto ya generado, con una revisión para descartar respuestas tardías. El nuevo módulo residirá fuera de app.js.

| Entrada al worker | Salida al editor |
| --- | --- |
| Identificador de revisión, main.tex en UTF-8, recursos adjuntos y versión del conjunto local | Estado, PDF como bytes, registro, advertencias, archivos ausentes y número de pasadas |

El worker usará un directorio virtual nuevo por trabajo y conservará los auxiliares entre pasadas de ese trabajo. Repetirá hasta estabilizar referencias, con un máximo inicial de tres pasadas y aviso si siguen pendientes. El editor podrá cancelar y terminar el worker. Limitar el tiempo, la memoria y el tamaño de los adjuntos, impedir comandos externos y restringir las lecturas al proyecto y al conjunto local. Un worker por sí solo no bloquea la red.

Para las imágenes, guardar los bytes en IndexedDB junto con la ruta relativa y el identificador del documento. Hoy elegir una imagen para previsualizarla no garantiza recuperarla tras recargar. Definir una exportación portátil con JSON, fuente y adjuntos. Detectar colisiones de nombres y rutas fuera del proyecto. Mostrar los archivos faltantes antes de compilar. Conservar la importación de JSON anteriores.

Para los errores, generar una tabla paralela de intervalos de líneas e identificadores de bloque durante el ensamblado, sin insertar marcas en el .tex. Si el error está en el preámbulo o en un paquete, mostrar el origen real. Ofrecer ir al bloque solo cuando la correspondencia sea fiable.

## Criterios para decidir si seguimos

| Caso | Evidencia exigida |
| --- | --- |
| Ejemplo de cálculo | PDF legible, acentos y símbolos presentes, referencias resueltas y fuente idéntico al de descarga. |
| Teléfono y escritorio | Registrar dispositivo, navegador, bytes transferidos, tiempo en frío y en caliente y memoria máxima cuando se pueda medir. Probar cancelación y una segunda compilación. |
| Sin red | Abrir la carpeta local con red bloqueada y volver a abrir Pages después de preparar la caché. Registrar las solicitudes del documento y del worker. Cero contactos externos, incluso al faltar un paquete. |
| Entradas difíciles | Probar una imagen ausente, una macro recursiva, una referencia indefinida y un paquete desconocido. Ningún fallo debe perder cambios ni dejar visible como actual un PDF anterior. |
| Ampliación | Medir por separado tablas, bibliografía, gráficos TikZ y paquetes añadidos por el usuario. Publicar una lista de compatibilidad a partir de las pruebas. |

El límite publicado para el sitio completo es de 1 GB. El presupuesto práctico debe salir de las mediciones en el teléfono. Si TikZ vuelve demasiado pesado el primer uso, ofrecerlo como conjunto adicional distribuido con el proyecto e indicar cuándo está preparado para trabajar sin red. Si el ejemplo básico falla sin acceso externo, detener la integración y evaluar otro puerto de TeX antes de ampliar la interfaz.

## Fuentes técnicas

- [Funcionamiento de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) y [límites de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- [SwiftLaTeX, API y distribución de archivos de TeX](https://github.com/SwiftLaTeX/SwiftLaTeX). Revisar especialmente el método setTexliveEndpoint y la sección sobre CTAN.
- [Invariantes del repositorio](../INVARIANTES.md) y [decisión sobre el transporte de proyectos](../decisiones/DEC-038-overleaf-como-transporte.md).
