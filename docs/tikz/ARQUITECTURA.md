# Arquitectura propuesta

## Estrategia
Tres niveles: asistido (plantillas y parámetros), paramétrico (objetos combinables), libre (TikZ/PGFPlots arbitrario). Priorizar el camino más corto de captura académica. Evitar un editor generalista o un intérprete TeX en JavaScript.

Modelo estructurado -> normalización/validación -> representación geométrica común -> SVG local y generador TikZ/PGFPlots -> exportador existente -> Overleaf. La vista previa es aproximada; el PDF es autoridad visual.

## Contrato candidato (a cerrar en P0)
Usar un tipo graphic, no contenedor, prefix fig, heading Figura, slash graf/tikz, en la tabla única. Por analogía con table, preferir un campo dedicado graphic frente a reutilizar options de image; auditar consumidores y documentar la decisión. Ejemplo:

```json
{
  "type": "graphic",
  "id": "b123",
  "title": "Parábola",
  "label": "fig:parabola",
  "content": "",
  "children": [],
  "graphic": {
    "schema": 1,
    "mode": "structured",
    "preset": "plot2d",
    "theme": "academic",
    "viewport": {"xmin": -3, "xmax": 3, "ymin": -1, "ymax": 9},
    "objects": [{"id": "g1", "type": "function", "expression": "x^2", "domain": [-3,3], "style": "primary"}],
    "layout": {"width": 0.8, "align": "center", "placement": "htbp"},
    "libraries": {"tikz": [], "pgfplots": []}
  }
}
```

En modo raw, content guarda un cuerpo literal con un entorno tikzpicture completo, sin preámbulo; graphic guarda solo modo, disposición y requisitos declarados. No doble fuente de verdad ni parser de vuelta desde código libre. Conversión estructurado -> libre explícita, con undo y confirmación si se pierde editabilidad. No incluir código generado redundante en snapshots.

Conservar título escapado, etiqueta única y semántica de contador de figure incluso sin caption. Reutilizar estrategia de figuras flotantes/no flotantes según contexto; no meter floats dentro de entornos incompatibles. Si se ajusta ancho, preservar legibilidad de texto y unidades; probar en PDF.

## API interna candidata
Funciones puras en scripts clásicos TexNotes: normalizeGraphic, validateGraphic, graphicRequirements, graphicToLatex, resolveGraphicGeometry, graphicToSvg (o representación SVG segura). Estado normalizado serializable, sin DOM ni funciones. Separar controlador, renderizador y lógica. No usar eval/new Function ni innerHTML con contenido no confiable. Crear SVG mediante DOM seguro o serialización escapada.

Expresiones: tokenizer + parser limitado (AST); operadores + - * / ^, paréntesis, constantes pi/e y funciones sin/cos/tan/sqrt/abs/exp/log. Documentar precedencia, asociatividad, multiplicación explícita, log natural y radianes. AST se evalúa localmente y se traduce a PGF (sin(deg(...)), etc.); alternativa para funciones complejas: coordenadas numéricas autocontenidas. Rechazar tokens desconocidos, limitar profundidad/muestras, separar discontinuidades y valores no finitos, no interpolar a través de polos. No ejecutar TeX ni JS libre en el navegador.

## Dependencias
TikZ + PGFPlots (compat=1.18 candidato, comprobar distribución), bibliotecas separadas de cada motor. Derivar requisitos de objetos y permitir declaraciones manuales en raw. Mostrar faltantes y habilitar tras autorización explícita mediante gestor actual, en una sola operación deshacible si procede. Un único plan canónico ordena y deduplica paquetes/bibliotecas, emite configuración después de cargas y antes de uso; respetar hyperref/cleveref. No activar paquetes para documentos sin gráficos; mantener salida previa byte a byte. Validar modo seguro: si elimina dependencias imprescindibles, impedir exportación inválida o mostrar bloqueo explícito, no suprimir figuras silenciosamente. No habilitar shell-escape, external ni motores nuevos por defecto.

## Modularidad
Crear assets/js/graphics/ con módulos pequeños según necesidad: model, registry/presets, dependencies, tikz, expression, geometry, svg, themes, editor, inspector, completion, surface. No crear archivos vacíos anticipadamente. Añadir carga clásica en index.html y scripts de comprobación/loader de pruebas siguiendo orden de dependencias. Mantener app.js bajo presupuesto.

Temas semánticos (primary, auxiliary, region, vector, label) con estilos locales/prefijados texnotes; evitar conflictos de nombres entre figuras y entre paquetes. SVG local para 2D; 3D posterior con proyección/malla acotada. Código raw muestra aviso de compilación necesaria, no previsualización falsa.

## Referencias técnicas
- https://tikz.dev/ (PGF/TikZ)
- https://tikz.dev/pgfplots/ (PGFPlots)
- https://ctan.org/pkg/pgf y https://ctan.org/pkg/pgfplots

Consultar documentación instalada/oficial antes de fijar sintaxis o versiones. Estos enlaces son documentación para desarrolladores, no recursos de ejecución del sitio.
