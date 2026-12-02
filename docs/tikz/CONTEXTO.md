# Contexto del repositorio

Base revisada: 3bad682b1b90a2a2823d292dfb8486b300014476. Volver a comprobar el HEAD antes de implementar.

## Hechos comprobados
- README: aplicación web estática, exportación LaTeX, editor por bloques y KaTeX local. TikZ/PGFPlots y TeX WASM están fuera del alcance vigente.
- INVARIANTES: exportación unidireccional desde el .tex, contenido literal, metadatos escapados, scripts clásicos, funcionamiento offline/file://, rutas relativas, salida determinista, paquetes autorizados, identidad y etiquetas únicas, presupuesto de app.js, sectores radiales estables, conservación del foco y transporte Overleaf exacto.
- DEC-036: gestor local de paquetes; TikZ requiere decisión propia; pdfLaTeX asumido; paquetes opcionales declarados y validados; cleveref al final.
- DEC-038: Overleaf como transporte; se envían .tex y notas.json; recibo de texto exacto y revisión de conflictos. No reconstruir estado desde TeX ni fusionar automáticamente.
- DEC-039: tablas estructuradas, precedente de modelo por bloque, normalización y edición asistida. booktabs tiene activación por contenido específica; no extrapolarla a TikZ sin decisión.
- block-tree.js: DRAFT_VERSION = 10. No asumir v9 ni reutilizar DEC-038 o DEC-039. Nueva versión (probablemente 11) solo si la migración lo exige; nueva decisión con siguiente ID libre (probablemente DEC-040).
- packages/plan.js: orden por slots core/bibliography/tables, beforeLinks personalizado, links, afterLinks; añadir un paquete nativo beforeLinks requiere revisar explícitamente el plan, no basta con registrarlo.
- Gestor de paquetes, sugerencias, plantillas, acciones, historial, exportación, referencias cruzadas y controles móviles son puntos de integración existentes.

## Archivos a inspeccionar antes de diseñar
| Área | Rutas |
|---|---|
| Contrato | README.md, INVARIANTES.md, PROTOCOLO.md, decisiones/DEC-036*, DEC-038*, DEC-039* |
| Datos | assets/js/block-types.js, block-tree.js, table-model.js, versions.js, version-storage.js, templates.js, portable-config.js |
| Generación | assets/js/latex-generator.js, build-document.js, packages/{native-packages,plan,state,validate,sty}.js |
| UI | assets/js/block-form.js, table-editor.js, desktop-cards.js, desktop-editor.js, mobile-panels.js, actions.js, action-bindings.js, index.html |
| Escritura | completion.js, suggestion-sources.js, editing-assist.js, macros.js, menu-config.js |
| Exportación | overleaf.js, overleaf-sync.js, content-check.js, content-check-ui.js, error-report.js |
| Pruebas | tests/load-app.mjs, generator.test.js, packages.test.js, pdflatex.test.js, table-model.test.js, arquitectura.test.js, interfaz-*.test.js, check-site.mjs |

Las rutas abreviadas de JS están bajo assets/js/. Inspeccionar además todos los consumidores mediante búsqueda de referencias, no limitarse a esta tabla.

## Reglas de trabajo
No tocar agentes.md/claude.md como fuente permanente; PROTOCOLO define el mecanismo de decisiones y documentación. No cambiar una invariante para hacer pasar una prueba. Si hay conflicto de alcance, registrar alternativa y resolverla explícitamente. Mantener guías en español y código coherente con los nombres del proyecto.
