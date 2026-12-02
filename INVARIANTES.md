# Invariantes

Reglas que valen para todo el repositorio y que **alguien vigila**. Esta es la
única capa que se lee siempre, antes de tocar cualquier archivo.

La condición de entrada es mecánica, no de importancia: **una invariante sin
guardián no entra aquí.** Si no puedes nombrar el archivo y la afirmación que
fallan cuando la regla se viola, lo que tienes es una justificación y su lugar
es `decisiones/`, o un rasgo del sistema y su lugar es el README.

Formato de cada entrada, que `tests/invariantes.test.js` comprueba:

```
### INV-NNN — enunciado en una línea
Guardián: `ruta/al/archivo` → "la afirmación, copiada LITERALMENTE del código"
```

La afirmación se copia tal como está escrita en el archivo fuente, con sus
barras invertidas dobles si las tiene. La prueba la busca como subcadena: si
alguien la renombra o la borra, la invariante se queda sin vigilancia y falla
aquí, no dentro de seis meses.

---

### INV-001 — La exportación es de ida: no existe reimportación desde el `.tex`
Guardián: `tests/generator.test.js` → "el documento es autocontenido y no lleva sobre de reimportación"

El `.tex` es un producto derivado: la copia maestra es la aplicación y Overleaf solo
compila. Por qué: [DEC-021](decisiones/DEC-021-aplicacion-copia-maestra.md),
[DEC-003](decisiones/DEC-003-sin-reimportacion.md).

### INV-002 — El contenido de un bloque llega al `.tex` sin un solo escape
Guardián: `tests/content-literal.test.js` → "ningún carácter reservado se escapa en el contenido"

Por qué: [DEC-004](decisiones/DEC-004-contenido-sin-escapar.md).

### INV-003 — Los metadatos y los títulos se escapan por completo
Guardián: `tests/content-literal.test.js` → "los metadatos y los títulos conservan el escapado completo, barra y llaves incluidas"

Es la contraparte de INV-002 y se rompe en la misma dirección: son dos
funciones distintas, `contentToLatex()` y `escapeMetadata()`.
Por qué: [DEC-004](decisiones/DEC-004-contenido-sin-escapar.md).

### INV-004 — El navegador carga scripts clásicos, nunca módulos ES
Guardián: `tests/check-site.mjs` → "los scripts no deben ser módulos ES"
Guardián: `tests/check-site.mjs` → "faltan scripts o el orden de carga es incorrecto"

Con `file://` un módulo no se descarga y la interfaz queda inerte.
Por qué: [DEC-002](decisiones/DEC-002-scripts-clasicos.md).

### INV-005 — `block-types.js` es la única fuente de verdad de los tipos de bloque
Guardián: `tests/generator.test.js` → "las opciones de index.html coinciden con la tabla de tipos"
Guardián: `tests/generator.test.js` → "el preámbulo deriva un \\newtheorem por cada tipo declarado"

Añadir un tipo es una entrada en la tabla y su `<option>`; el preámbulo se
deriva. Por qué: [DEC-005](decisiones/DEC-005-tabla-unica-de-tipos.md).

### INV-006 — Ni el sitio ni el proyecto cargan nada remoto
Guardián: `tests/invariantes.test.js` → "INV-006: ni el sitio ni el proyecto cargan nada remoto"

La aplicación y las páginas de `diagnostico/` funcionan abiertas por doble clic y sin red. KaTeX y sus fuentes
se distribuyen con el sitio. `package.json` sigue sin `dependencies` ni
`devDependencies`.

### INV-007 — Todas las rutas del sitio son relativas
Guardián: `tests/check-site.mjs` → "Las rutas internas no deben partir de la raíz"

Para servir igual en un dominio raíz y en una subruta de proyecto de Pages.

### INV-008 — La generación es determinista y hay un archivo de referencia exacto
Guardián: `tests/generator.test.js` → "el ejemplo genera exactamente el archivo de referencia"

El mismo estado produce la misma cadena, byte a byte. Cuando el formato cambia
a propósito, se regenera con `npm run build:example` y el diff del `.tex` es la
prueba visible de qué cambió.

### INV-009 — El preámbulo conserva el núcleo y carga paquetes autorizados una sola vez
Guardián: `tests/generator.test.js` → "el preámbulo conserva el núcleo y solo añade paquetes autorizados"
Guardián: `tests/packages.test.js` → "el plan solo emite paquetes activos válidos y conserva el orden canónico"

`natbib`, `hyperref` y `booktabs` se activan con el contenido que los necesita. Los demás paquetes requieren
una declaración habilitada y validada. `cleveref` se carga al final. Los estilos propios
incrustados viajan en el mismo archivo. [DEC-036](decisiones/DEC-036-gestor-de-paquetes.md)

### INV-010 — Los identificadores de bloque son únicos en todo el árbol
Guardián: `tests/identificadores.test.js` → "los identificadores de bloque son únicos en todo el árbol"

Las copias reciben identificadores propios y los movimientos conservan los de toda la rama. Véase [DEC-024](decisiones/DEC-024-identidad-de-bloques.md).

### INV-011 — Las etiquetas de bloque son únicas en todo el árbol
Guardián: `tests/cross-references.test.js` → "las etiquetas de bloque son únicas en todo el árbol"

Se conserva la primera al migrar. Duplicar, pegar y aplicar plantillas vacían las etiquetas de la copia. Mover conserva cada destino. [DEC-027](decisiones/DEC-027-etiquetas-de-bloque.md)

### INV-012 — `app.js` no crece: lo nuevo vive en su propio script
Guardián: `tests/arquitectura.test.js` → "app.js no supera su presupuesto de bytes"

El presupuesto está en la prueba y solo baja. Al extraer una sección se rebaja en el mismo commit. Subirlo exige una decisión nueva. [DEC-030](decisiones/DEC-030-app-js-solo-cableado.md)

### INV-013 — Los sectores conservan su posición al cambiar de disponibilidad
Guardián: `tests/actions.test.js` → "el menú del bloque conserva sus ocho posiciones cuando cambian los sectores habilitados"
Guardián: `tests/menu-config.test.js` → "la resolución mantiene las ocho posiciones e incorpora los sectores predeterminados"

Un sector deshabilitado mantiene su sitio en el anillo. En un menú personal, la persona elige las posiciones y los intercambios. Las estadísticas de uso pertenecen a las sugerencias de escritura. [DEC-032](decisiones/DEC-032-menu-de-la-tarjeta.md)

### INV-014 — El nivel de cada encabezado generado es el que calcula outlineEntries()
Guardián: `tests/generator.test.js` → "los comandos y títulos emitidos coinciden en orden con el esquema"

La comparación incluye el tema, los textos anidados y los encabezados situados
dentro de otros entornos. [DEC-035](decisiones/DEC-035-nivel-por-profundidad.md)

### INV-015 — Mover un bloque editado y deshacer conserva su id, su borrador y el foco del campo
Guardián: `tests/interfaz-tarjetas.test.js` → "mover y deshacer conserva la edición por id y el foco en portátil"
Guardián: `tests/interfaz-tarjetas.test.js` → "mover y deshacer conserva la edición por id y el foco en móvil"

La prueba comprueba la ruta después de ambas operaciones. [DEC-037](decisiones/DEC-037-acciones-y-edicion-de-bloques.md)

### INV-016 — La exportación incluye el botón para crear un proyecto en Overleaf y su script
Guardián: `tests/check-site.mjs` → "Falta el botón Crear proyecto en Overleaf"
Guardián: `tests/check-site.mjs` → "Falta el script overleaf.js"

### INV-017 — El paquete de Overleaf lleva el LaTeX generado byte a byte
Guardián: `tests/overleaf.test.js` → "el archivo LaTeX del paquete es byte a byte igual al documento generado"

El recibo de `notas.json` conserva esa salida para comparar las ediciones.
[DEC-038](decisiones/DEC-038-overleaf-como-transporte.md)
