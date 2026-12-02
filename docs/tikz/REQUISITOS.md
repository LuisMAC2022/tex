# Requisitos y criterios de aceptación

P0 = obligatorio MVP salvo indicación; P1 = ampliación; P2 = especializado. Fases de entrega se nombran F0–F5 para no confundir prioridades.

| ID | Prioridad | Requisito y criterio verificable |
|---|---|---|
| R01 | P0 | Nuevo bloque en tabla única; inserción, edición y eliminación disponibles en móvil y escritorio; sin hijos. |
| R02 | P0 | Código libre literal, no escapado ni interpretado por JS; título/metadata escapados. |
| R03 | P0 | Modelo estructurado normalizado e idempotente; JSON portable; documentos v1–v10 preservan contenido y salida. |
| R04 | P0 | Clonado profundo, copiar/pegar, duplicar, mover, undo/redo, plantillas, autoguardado y versiones conservan figura; duplicados limpian etiqueta global. |
| R05 | P0 | Exportación determinista y autocontenida, sin assets adicionales para figuras generadas; conserva .tex + notas.json y recibo Overleaf exacto. |
| R06 | P0 | Paquetes y bibliotecas autorizados, deduplicados, orden estable; faltantes diagnosticados; modo seguro no produce exportación inválida silenciosa. |
| R07 | P0 | Etiqueta fig única, referencia y contador válidos con/sin pie, floats solo en contexto válido. |
| R08 | P0 | Plantillas: una/varias funciones 2D, región bajo curva, tangente (pendiente explícita), vectores y geometría plana básica. Parámetros mínimos con valores útiles por defecto. |
| R09 | P0 | SVG local actualizable, aviso de aproximación, fallback de código raw; sin dependencia remota ni TeX en navegador. |
| R10 | P0 | Parser matemático seguro y acotado; radianes, dominio, singularidades y errores reproducibles; no eval ni Function. |
| R11 | P0 | Preflight y mapa de líneas identifican bloque y error; no afirmar que análisis estático certifica TeX. |
| R12 | P0 | Interacción accesible por teclado y táctil; sin pérdida de foco/borrador; vista previa no bloquea escritura. |
| R13 | P0 | Sin nuevas dependencias npm, módulos ES en navegador, CDN, servidor ni rutas absolutas; app.js dentro del presupuesto. |
| R14 | P1 | Objetos y relaciones geométricas (punto medio, intersección), IDs locales, dependencias acíclicas, estilos y temas. |
| R15 | P1 | Comandos rápidos y autocompletado contextuales; sin colisiones, registro de acciones existente, posiciones radiales estables. |
| R16 | P1 | Superficies 3D, curvas de nivel, campos vectoriales, planos tangentes; límites de malla/muestreo. |
| R17 | P1 | Datos tabulares incorporados al TeX sin archivos externos; perfiles de calidad y temas personales portables. |
| R18 | P2 | Circuitos, diagramas, árboles, química y otras extensiones por módulos; cada una con decisión de compatibilidad y pruebas. |
| R19 | P0 | Pruebas de compilación real de figuras soportadas en pdfLaTeX, y suite existente sin regresiones; reportar skips. |
| R20 | P0 | Documentación y decisiones conforme a PROTOCOLO; regenerar derivados, no editarlos a mano. |

## No objetivos MVP
Compilador TeX WASM, TikZJax como requisito, servidor de compilación, parser universal TikZ->JSON, editor vectorial general, CAS, shell-escape, reimportación .tex, sincronización automática, circuitos y 3D.

## UX
Ruta ideal: añadir gráfico -> seleccionar plantilla -> cambiar función/dominio -> insertar. Valores por defecto útiles; controles avanzados plegados; previsualización inmediata sin impedir entrada de texto inválido provisional. Mostrar código generado copiable y modo libre editable. No obligar a conocer bibliotecas ni escribir preámbulo. Reutilizar componentes existentes antes de crear nuevos.
