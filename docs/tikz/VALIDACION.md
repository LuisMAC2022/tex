# Validación, medición y riesgos

## Procedimiento
En entorno de desarrollo con Node y herramientas existentes: npm run check:js; npm test. Regenerar con npm run build:example solo si contrato cambia; el ejemplo previo debe permanecer idéntico si no contiene gráficos. npm run inventario cuando cambian pruebas; npm run bendecir solo después de revisar anclas afectadas. Verificar que el diff de derivados sea esperado. Usar CI y los helpers actuales para Chromium y pdfLaTeX; no tratar pruebas omitidas por falta de herramienta como éxito de compilación.

## Matriz mínima
| Área | Casos |
|---|---|
| Modelo | normalización idempotente, v1–v10, malformed/import inválido, clone profundo, undo, versiones, plantillas |
| Exportación | raw literal, título escapado, etiquetas fig únicas, figura sin pie, raíz/anidada, mapa de líneas, TeX previo exacto |
| Dependencias | sin gráficos, varias figuras, biblioteca duplicada, paquete deshabilitado, autorización, modo seguro, orden hyperref/cleveref |
| Transporte | .tex exacto y notas.json con figura editable; recibo y flujo de conflictos sin cambios |
| Matemáticas | precedencia, potencias, signos, trigonometría radianes, log, dominio, polos, NaN/Infinity, límites de recursos |
| Preview | SVG seguro, coordenadas coherentes, texto escapado, discontinuidad, raw sin falsa vista previa |
| UI | teclado, móvil, autoguardado parcial, foco, movimiento/undo, inserción y edición, ausencia de red/file:// |
| PDF | fixture de cada plantilla y raw, varias figuras, nested, caption/ref, pdfLaTeX sin shell-escape |

Fixtures de exportación: golden exacto; comparación numérica entre AST y muestras; compilación con TeX instalado y registro de errores. Para CI reproducir versiones de herramientas existentes.

## Medición de productividad
Metas propuestas (no medidas): 70–90% menos instrucciones manuales en plantillas, función básica en 15–30 s después de familiarización, cero dependencias remotas, vista previa reactiva. Comparar con escritura TikZ tradicional en mismo dispositivo, usuario y tarea; realizar varias repeticiones, registrar mediana y rango, interacciones, caracteres manuales, errores y correcciones. No comparar líneas generadas con clics como si fueran la misma unidad.

Tareas: función cuadrática, dos curvas, área definida, tangente, vectores, triángulo; 3D y diagramas solo en fases posteriores. Registrar compilación fría/caliente, tamaño de TeX, p95 de actualización de preview y dispositivo/navegador. Fijar umbrales realistas tras baseline; candidato p95 <150 ms para 2D normal y sin bloqueo perceptible de entrada. Usar límites de muestras y complejidad; no sacrificar corrección matemática por rapidez.

## Riesgos y mitigación
- Divergencia SVG/TeX: AST compartido, pruebas numéricas, aviso de aproximación y PDF final.
- Pérdida de estado: campo único, migraciones y roundtrip de proyectos, undo antes de convertir a raw.
- Paquetes y modo seguro: autorización explícita, dependencia declarada, diagnóstico bloqueante cuando sea necesario.
- Inyección: parser limitado, validación de opciones/números, escape de etiquetas/metadatos y SVG seguro; raw TeX es deliberadamente literal y requiere documento de confianza.
- Complejidad excesiva: gates, MVP 2D, no WASM ni editor universal.
- Rendimiento móvil: límites de muestreo, actualización diferida y render bajo demanda.
- Cambios de main: reauditar contrato y número de decisiones/esquema; no sobrescribir trabajo ajeno.

## Registro de evidencia (rellenar por fase)
Fase / commit / fecha / entorno / comando / resultado / skips / requisitos / limitaciones / decisión de puerta. No hay resultados de ejecución en el commit de planificación.
