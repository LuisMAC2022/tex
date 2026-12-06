<!--
  Convención de este archivo, para quien lo mantenga:

  «Guillemets» = un rótulo de ESTA aplicación, copiado literal de la pantalla.
  tests/documentacion.test.js comprobará que cada uno siga existiendo en
  index.html o en assets/js/app.js, así que renombrar un botón y olvidarse de
  esta guía romperá npm test.

  La regla es exacta a propósito: la negrita queda libre para el énfasis y no
  la mira nadie. Si necesitas escribir algo entre guillemets que NO sea un
  rótulo, usa comillas. Los controles de Overleaf van en *cursiva*, porque no
  están en nuestro árbol y no podemos vigilarlos.

  Esta guía no nombra archivos internos, rutas ni comandos: eso es la guía de
  desarrollo. La única excepción es index.html, que es lo que se abre.
-->

# Guía de uso

Cómo pasar de unos apuntes de clase a un PDF, sin saber programar y sin haber
usado LaTeX antes. No hay nada que instalar.

Si en algún momento algo no cuadra con lo que ves en pantalla, manda la pantalla:
este texto puede haberse quedado atrás.

---

## Índice

1. [Qué es esto y qué no](#1-qué-es-esto-y-qué-no)
2. [Tu primera nota, en cinco minutos](#2-tu-primera-nota-en-cinco-minutos)
3. [Los tipos de bloque](#3-los-tipos-de-bloque)
4. [Meter un bloque dentro de otro](#4-meter-un-bloque-dentro-de-otro)
5. [Repetir cosas: cuatro botones parecidos](#5-repetir-cosas-cuatro-botones-parecidos)
6. [Símbolos matemáticos](#6-símbolos-matemáticos)
7. [Guardar el trabajo](#7-guardar-el-trabajo)
8. [Lo que tienes que escribir tú](#8-lo-que-tienes-que-escribir-tú)
9. [Cuando Overleaf da error](#9-cuando-overleaf-da-error)

---

## 1. Qué es esto y qué no

Esta aplicación es una **libreta que escribe LaTeX por ti**. Tú rellenas campos y
eliges de una lista qué es cada trozo —un teorema, una definición, una fórmula, una
lista—, y ella arma el archivo `.tex` completo, con su preámbulo y sus entornos bien
puestos.

**No compila nada.** El PDF lo hace [Overleaf](https://www.overleaf.com). El camino
es siempre el mismo y va en una sola dirección:

```
   esta aplicación   →   copias el código   →   Overleaf   →   PDF
```

Tres consecuencias que conviene saber desde el principio:

- **La aplicación es la copia maestra.** Corrige aquí los apuntes y vuelve a
  generar el archivo para compilarlo en Overleaf. Exporta el proyecto JSON
  para conservar o trasladar una copia editable.
- **Nada sale de tu navegador.** No hay servidor, no hay cuenta, no se envía nada a
  ninguna parte. Funciona sin internet.
- **Y por eso mismo, tu trabajo vive solo en este navegador y en este aparato.** Si
  borras los datos de navegación, si abres la página en otro ordenador o en el móvil,
  o si usas una ventana de incógnito, **no vas a encontrar lo que escribiste**. Ver
  [Guardar el trabajo](#7-guardar-el-trabajo).

---

## 2. Tu primera nota, en cinco minutos

### Abrir

Haz doble clic en el archivo `index.html`. Se abre en el navegador como cualquier
página. No hace falta nada más.

### Rellenar la cabecera

Arriba, en «Datos del documento», ya vienen escritos el curso, el profesor y la
fecha de hoy. Cámbialos si no son los tuyos; al restaurar un borrador vuelve su
fecha guardada.

En «Numerar hasta», elige el último nivel que llevará número, desde «Sección»
hasta «Subpárrafo». El valor inicial es «Subsubsección». Activa
«Reiniciar definiciones y teoremas en cada sección» para que cada tipo de
enunciado numerado empiece en 1 dentro de la sección y lleve su número delante
(por ejemplo, **2.1**). El bloque de tema cuenta como sección. La lista de
bloques y «Esquema» se actualizan al cambiar estas opciones, que se guardan con
el documento.

**El único campo obligatorio es el título.** Sin título la aplicación no genera el
documento y te lo dice junto al campo. Autor, curso, profesor y fecha son opcionales.

El campo «Tema o unidad» crea un apartado con ese nombre dentro del PDF. Si lo
dejas vacío, no aparece.

### Añadir el primer bloque

Baja a «Contenido». Un bloque es un trozo de la nota: un párrafo, un teorema, una
fórmula. Se añaden de uno en uno:

1. Elige el tipo en la lista desplegable —empieza por «Texto»—.
2. El «Título del bloque (opcional)» es justo eso, opcional. En un teorema es donde va su nombre
   (“Fubini”); en un texto crea un subapartado.
3. Escribe en «Contenido». No puede quedar vacío: si lo dejas así, la aplicación
   te avisa junto al campo.
4. Pulsa «Añadir bloque» o **Añadir** en la barra del teléfono.

El bloque aparece en la lista de abajo con sus botones propios. Repite para el resto.

### Generar y llevarlo a Overleaf

Pulsa «Exportar» en la barra superior, también mientras estás en «Escribir».
La paleta se despliega bajo el botón sin cambiar de vista. Puedes buscar por
nombre, recorrer los resultados con ↑ y ↓ y ejecutar con Intro. Ciérrala con
Escape o pulsa fuera de ella para seguir escribiendo.

1. Elige «Generar documento» (o «Regenerar» en el portátil) para actualizar
   «Código LaTeX» y «Comprobación previa a Overleaf» en «Resultado». Para guardar
   solo el archivo elige «Descargar .tex actualizado». Una nota sin título se
   exporta sin portada.
2. Elige «Crear proyecto en Overleaf» en la paleta para enviar el código
   generado junto a la copia editable a un proyecto nuevo.
3. Abre «Proyecto vinculado de Overleaf» y pega la dirección en
   «URL del proyecto de Overleaf» para conservar el vínculo con el documento.
4. Para publicar cambios en ese proyecto, pulsa «Actualizar en Overleaf».
   Si omites la comprobación, descarga antes una copia desde Overleaf.
   Pulsa «Descargar paquete» y luego «Abrir proyecto». En Overleaf, sube ambos
   archivos y confirma el reemplazo.
5. Para traer la copia de Overleaf, usa «Traer de Overleaf». Puedes elegir
   el ZIP descargado en Overleaf o seleccionar juntos el archivo LaTeX
   y la copia editable. Desde «Actualizar en Overleaf» puedes llevar a
   cabo el mismo paso con «Comprobar Overleaf».
6. Si el documento está al día, puedes seguir con la copia local.
   Continuar desde Overleaf carga una revisión posterior y guarda un respaldo.
   Si hay cambios en los dos lados, elige la copia que quieres usar.
   La otra queda en «Versiones». Puedes importar un documento distinto en el
   mismo panel.
7. Si Overleaf tiene ediciones, abre «Informe de ediciones». Los signos
   + y − indican líneas añadidas y quitadas. Desde el informe puedes ir a
   la tarjeta del bloque o copiar el fragmento para revisarlo en la app.
   Marca los grupos que hayas revisado antes de descargar otro paquete.

El ejemplo usa los paquetes incluidos en Overleaf.

Al generar aparece «Archivos que debes subir a Overleaf» si el documento hace
referencia a archivos externos. Cada ruta enlaza al bloque que la usa. Sube
esos archivos al proyecto de Overleaf conservando las rutas de la lista.

> Si el navegador no permite copiar, abre «Código LaTeX», selecciona el
> texto y cópialo con Ctrl+C (⌘C en Mac).

### Cambiar de nota en la biblioteca local

Pulsa «Mis documentos» para activar la biblioteca de esta rama. Si había un
borrador recuperable y no hay otra edición en pantalla, aparece al abrirla.
Si hay dos ediciones, resuelve primero el aviso de recuperación. En la
biblioteca, «Nuevo documento» abre una nota vacía y tocar otro nombre guarda
la nota actual y abre la elegida. Al recargar se abre la última nota, incluso
si quedó un bloque sin confirmar. Si otra pestaña modificó la biblioteca o
se agotó el espacio, no se cambia de nota hasta que se pueda guardar.

No tienes que poner un título para guardar ni exportar. En la lista se usa el
primer bloque, o la fecha cuando la nota está vacía. «Guardar versión» conserva
un punto de restauración de la nota abierta. La biblioteca vive en este
navegador; usa «Exportar proyecto» para llevar una nota a otro equipo.

### Atajos de exportación

La paleta muestra los atajos junto a cada comando en equipos con ratón.
Funcionan también con la paleta cerrada, incluso mientras escribes. Un
diálogo abierto o el foco en los símbolos o en el anillo tienen prioridad.

| Comando | Windows y Linux | macOS |
| --- | --- | --- |
| «Descargar .tex actualizado» | Alt+Mayús+D | ⌥⇧D |
| «Crear proyecto en Overleaf» | Alt+Mayús+O | ⌥⇧O |
| «Copiar código» | Alt+Mayús+C | ⌥⇧C |
| «Generar documento» / «Regenerar» | Alt+Mayús+R | ⌥⇧R |
| «Descargar .tex en modo seguro» | Alt+Mayús+M | ⌥⇧M |
| «Gestionar paquetes» | Alt+Mayús+P | ⌥⇧P |

Si el sistema usa Alt+Mayús para cambiar la distribución del teclado, abre
la paleta para ejecutar el comando sin esa combinación.

---

## 3. Los tipos de bloque

| Eliges | Sale en el PDF |
| --- | --- |
| «Texto» | Un párrafo normal. Con título, además, un subapartado con ese nombre. |
| «Ecuación destacada» | La fórmula centrada, en su propio renglón. |
| «Expresión matemática en línea» | La fórmula dentro del renglón, sin cortar el párrafo. |
| «Definición» | Un recuadro `Definición 1`, numerado. |
| «Teorema» | `Teorema 1`. |
| «Proposición» | `Proposición 1`. |
| «Demostración» | Entorno proof; el título opcional sustituye a su encabezado. |
| «Ejemplo» | `Ejemplo 1`. |
| «Nota» | `Nota 1`. |
| «Lista con viñetas» | Una lista de puntos. |
| «Lista numerada» | Una lista 1, 2, 3. |
| «Bibliografía (IEEE)» | Referencias numeradas entre corchetes. |
| «Imagen» | Una imagen con pie de figura opcional. |

**En las listas, cada renglón con texto es un elemento.** Escribe en «Contenido» y
sangra con dos espacios o un tabulador por nivel. El tipo de bloque determina el
nivel raíz. Cada sublista toma el tipo de la lista que la contiene, salvo que su
primer elemento empiece por `- ` o `* ` para viñetas, o por `1. ` o `1) ` para
numeración. Puedes pegar líneas con marcadores. Escribe `{}- ` para imprimir un
guion al principio de un elemento.

Con el cursor en una línea o con varias líneas seleccionadas, usa «Sangrar»
(Alt+Mayús+G o ⌥⇧G en Mac) y «Quitar sangría» (Alt+Mayús+Q o ⌥⇧Q en Mac). Intro
conserva la sangría y el marcador e incrementa los números. En un punto vacío
con sangría, Intro quita un nivel. Tab recorre los controles.

«Vista previa de las matemáticas» muestra la lista anidada. Si agotas los cuatro
niveles del mismo tipo o los seis entornos combinados, verás un aviso junto a
«Contenido» y los elementos más profundos aparecerán en el último nivel disponible.
Si el bloque entero alcanza el límite, sus elementos aparecerán como párrafos.

Las listas de un borrador anterior conservan sus guiones, números y demás
prefijos como texto. Al cambiar su «Contenido» se aplican las reglas de sangría y
marcadores. Cambiar solo el título, copiar o mover el bloque conserva su formato.

**En la bibliografía, escribe una referencia por línea.** Cada línea con texto
se convierte en un `\bibitem`. Usa un solo bloque por documento para evitar
claves repetidas.

**Cada tipo lleva su propia cuenta.** `Teorema 1`, `Teorema 2`… van por un lado y
`Definición 1`, `Definición 2`… por otro. Los números **no se reinician** en cada
apartado: siguen corridos hasta el final del documento. Es a propósito.

### Insertar y editar una imagen

1. Selecciona «Imagen». En «Opciones de imagen», escribe la ruta en «Archivo de imagen» o usa «Elegir archivo…» para rellenar el nombre y obtener una miniatura local. Sube el archivo al proyecto de Overleaf en esa misma ruta. El proyecto guarda la ruta y los ajustes de la imagen.
2. Escribe el pie en «Título del bloque (opcional)». Ajusta «Ancho de la imagen» con el deslizador o elige «Pequeña» (40 %), «Mediana» (60 %), «Grande» (80 %) o «Ancho completo» (100 %). Si indicas «Altura máxima (cm, opcional)», la escala respeta ambos límites y mantiene las proporciones antes de girar.
3. Pulsa «Girar 90°» o ajusta «Ángulo de giro (grados)». Elige «Izquierda», «Centro» o «Derecha» en «Alineación de la imagen» y completa «Posición de la figura» o «Etiqueta» si las necesitas.
4. Comprueba la ruta o la miniatura en «Vista previa de la imagen» y usa «Añadir bloque». Para volver a cargar sus ajustes, abre «Editar» en el bloque y confirma con «Guardar cambios».

La ruta vacía impide añadir la imagen. Los avisos por espacios, caracteres reservados de LaTeX, mayúsculas en la extensión o formatos distintos de PNG, JPG, JPEG y PDF permiten guardarla. Al añadir la imagen dentro de un teorema o una lista, aparece en ese sitio y el pie se compone como párrafo. El ancho es un porcentaje del ancho de texto del documento. En una lista con sangría, un porcentaje menor deja más espacio para los márgenes. «Posición de la figura» se aplica a las imágenes flotantes.

---

## 4. Meter un bloque dentro de otro

Es lo único que cuesta un poco. Sirve para, por ejemplo, poner una lista «dentro»
de un teorema en vez de después de él.

1. En el bloque que quieres como contenedor, pulsa «Añadir dentro».
2. Mira la frase que hay justo encima del formulario: **siempre dice dónde va a caer
   el bloque siguiente**. Ésa es tu brújula; si dudas, léela.
3. Añade el bloque como siempre. Cae dentro.
4. El destino **se queda fijado**: el siguiente bloque también caerá ahí. Es cómodo
   para meter varios seguidos.
5. Para volver a escribir al nivel de siempre, pulsa «Añadir en la raíz».

Se puede anidar tantos niveles como quieras. Cada bloque muestra su nivel y de quién
depende, por ejemplo, **Nivel 2 · dentro de Teorema 1 (Fubini)**.

La insignia identifica el tipo de bloque. En los encabezados indica **Sección**,
**Subsección**, **Subsubsección**, **Párrafo** o **Subpárrafo**. El título lleva el
mismo número que en el PDF cuando el encabezado está numerado. Por ejemplo, con
el tema “Unidad 1”, un Texto “A” con un Texto “B” dentro y un Texto “C” en la raíz,
la lista muestra **Subsección 1.1 A**, **Subsubsección 1.1.1 B** y
**Subsección 1.2 C**. Los bloques de teorema muestran su tipo, su número y, si
tienen título, el título entre paréntesis. Los demás muestran su tipo y el título
si lo tienen.

Si un encabezado queda dentro de un entorno como una definición, aparece el aviso
**Encabezado dentro de Definición: LaTeX lo admite pero rompe la jerarquía**.
Las acciones y los anuncios usan las mismas etiquetas de la lista.

«Añadir dentro» está disponible en texto, entornos tipo teorema y listas.

### Los demás botones de cada bloque

- «Editar» abre el bloque en el formulario de arriba. Mientras editas, **Añadir
  bloque** pasa a llamarse **Guardar cambios** y el encabezado **Editar bloque**
  muestra la etiqueta de la lista. Lo que haya dentro del bloque se
  conserva.
- **Subir** y **Bajar** lo mueven **solo entre sus iguales**, sin sacarlo de donde
  está. En los extremos el botón aparece apagado.
- **Anidar** coloca el bloque como último hijo del hermano anterior. **Sacar** lo
  coloca inmediatamente después de su padre, al mismo nivel que este. Los dos
  conservan todos sus hijos. Con el foco en los controles de un bloque, pulsa
  `Alt+Shift+→` para anidar o `Alt+Shift+←` para sacar. Si un movimiento no se
  puede hacer, el atajo anuncia el motivo.
- Después de mover un bloque, el resumen indica los cambios de número o nivel.
  Si hay una edición abierta, el foco vuelve a su campo y se conserva el texto pendiente.
  En otro caso, subir, bajar, anidar o sacar devuelve el foco al control de acciones.
- **Mover…** traslada una rama. Elige el destino, la posición y «Mover bloque».
  Sin edición abierta, el foco vuelve a «Editar» en la tarjeta movida.
  Deshacer el movimiento recupera su posición y conserva la edición del mismo bloque.
  Si el bloque editado desaparece, se anuncia la cancelación y se enfoca «Añadir bloque».
- «Eliminar» pide confirmación y te dice cuántos bloques se van con él.

---

## 5. Repetir cosas: cuatro botones parecidos

Tienen nombres que se parecen y hacen cosas distintas. Merece la pena leerlo una vez.

| Botón | Qué hace | Cuándo lo quieres |
| --- | --- | --- |
| **Duplicar** | Deja una copia **justo debajo**, al mismo nivel, con todo lo que tuviera dentro. De un solo paso: no eliges destino. | “Otro teorema igual que éste, para cambiarle dos cosas.” |
| **Copiar bloque** | Guarda el bloque en una **bandeja** de la aplicación. No lo mueve ni lo cambia. Luego «Pegar bloque» lo coloca donde diga la frase del formulario. | “Quiero esta lista también dentro de aquel otro teorema.” |
| **Copiar texto** | Manda el contenido del bloque al **portapapeles del sistema**, para pegarlo con `Ctrl+V` donde sea, incluso fuera de la aplicación. | “Me llevo este párrafo al correo.” |
| «Copiar código» | Genera y copia **el documento entero**, con tus últimos cambios. Es el de arriba, el que usas para Overleaf. | Siempre que vayas a Overleaf. |

Sobre la bandeja:

- **No se vacía al pegar.** Pega el mismo bloque tantas veces y en tantos sitios como
  necesites.
- Cada pegado es **independiente**: editar una copia no cambia las demás ni el
  original.
- **La bandeja no se guarda.** Vive solo en la pestaña abierta; si recargas, se pierde
  (el resto de tu nota, no).

---

## 6. Símbolos matemáticos

Desde «Contenido» o desde otro campo del bloque, pulsa `Alt+Mayús+S` (`⌥⇧S` en
macOS). También puedes abrir «Símbolos matemáticos» y enfocar «Buscar símbolo». El buscador acepta nombres como “para todo” y comandos
como `forall`. `↓` pasa al primer resultado e `Intro` lo inserta directamente.

- Usa las flechas en la rejilla para recorrer los símbolos, e `Inicio` y `Fin` para
  ir a los extremos. `Re Pág` y `Av Pág` cambian de categoría. `↑` desde la primera
  fila vuelve al buscador. Escribir en la rejilla añade texto a la búsqueda.
- Activa un símbolo con `Intro`, `Espacio` o un clic. Se inserta donde estaba el
  cursor y vuelve el foco. Si abriste el tablero desde un control como «Tipo de bloque»,
  el símbolo va a «Contenido» y el foco vuelve al control.
- Desde la rejilla, `Escape` vuelve al campo con su selección. Desde el buscador,
  el primer `Escape` borra el texto de la búsqueda. Si ya está vacía, vuelve al
  campo. `Alt+Mayús+S` o `⌥⇧S` vuelven directamente desde cualquier parte del tablero.
- **Recientes** es la primera categoría y reúne los últimos doce símbolos distintos
  que insertaste. El historial se conserva en este navegador fuera del borrador.
- Consulta «Atajos de teclado» al final del formulario para ver las combinaciones.

Los símbolos funcionan igual dentro y fuera de los bloques de ecuación. Dentro de un
párrafo normal, rodea la fórmula de `$…$` para que salga bien.

### Vista previa al escribir

«Vista previa de las matemáticas» muestra las fórmulas de «Contenido» y del
bloque guardado. En un párrafo, prueba `Sea $x \in \mathbb{R}$.` El aviso
**No se pudo previsualizar** permite seguir editando y exportando. La compilación
en Overleaf comprueba el documento completo.

### Comprobación antes de exportar

Debajo de «Contenido» aparecen los avisos de LaTeX después de una pausa al
escribir. Cada aviso indica la línea y la columna dentro del bloque. La
estructura muestra el recuento por bloque. En listas y bibliografías, abre y
cierra cada fórmula dentro de un mismo elemento.

Al pulsar «Generar documento», el resumen «Comprobación previa a Overleaf»
agrupa los avisos. Usa el enlace **Ir al bloque** para enfocar su botón «Editar».
Después de guardar cambios en un bloque o de modificar la estructura, vuelve a
generar para actualizar el resumen; «Copiar código» y «Descargar .tex actualizado» también lo
actualizan. Puedes copiar o descargar el contenido original aunque aparezcan avisos.

---

## 7. Guardar el trabajo

La sesión guarda el bloque en curso para recuperarlo al abrir. En «Versiones y copias del proyecto», **Guardar versión** conserva un punto al que puedes volver. Puedes darle nombre. Generar, copiar y descargar el código guardan una versión automática si el documento cambió. Al copiar o descargar un resultado anterior, el editor actualiza el código con los cambios confirmados.

- **Ver cambios** compara la versión con el documento actual. **Restaurar** guarda antes un respaldo. **Deshacer cambio de estructura** permite volver atrás en la sesión.
- **Renombrar** y **Eliminar** actúan sobre la versión elegida. Las versiones manuales se conservan hasta que las elimines. Se guardan las últimas 30 automáticas de cada documento, u ocho si el navegador solo ofrece el almacenamiento alternativo.
- **Exportar proyecto** descarga el JSON con los bloques, macros y versiones del documento. Marca **Incluir la configuración portátil** si quieres llevar también alias, plantillas y preferencias. Guarda el archivo en Drive o en un repositorio privado para pasarlo entre teléfono y portátil.
- **Importar proyecto** guarda primero un respaldo, combina las versiones por id e indica cuáles omitió. En la lista también puedes recuperar el respaldo anterior a una importación.
- Si tenías un borrador antiguo, la versión **Borrador guardado (migrado)** queda disponible en el primer arranque. El panel indica si el navegador concedió almacenamiento persistente y cuánto espacio está en uso.

---

### Probar una fusión de versiones (rama de concepto)

Abre «Versiones y copias del proyecto», elige «Probar fusión de versiones» y
pulsa «Cargar ejemplo». Una copia mueve un teorema y la otra amplía su texto:
ambos cambios quedan juntos. Las dos cambiaron la misma ecuación; elige
qué contenido conservar o escribe una combinación. La vista previa aparece
cuando se resuelven todos los conflictos.

Con archivos propios, abre «Elegir mis archivos JSON», carga la base común y
las dos exportaciones del mismo documento, y pulsa «Comparar archivos». El
prototipo no busca una base automáticamente. «Descargar copia fusionada» crea
`notas-fusionadas.json` e incluye los tres estados de entrada como versiones;
no cambia tu nota ni modifica los archivos que cargaste. Para abrir el resultado,
usa «Importar proyecto» cuando hayas revisado la copia.

## 8. Lo que tienes que escribir tú

**La aplicación copia tu contenido tal cual, sin tocar ni un carácter.** Eso es lo que
te permite pegar aquí un trozo de LaTeX de otro documento —un `align`, una tabla— y
que llegue intacto. Y es también lo que pone en tus manos los cinco caracteres que
LaTeX se reserva.

| Escribes | Sale |
| --- | --- |
| `Usa \textbf{este término}.` | tal cual, en negrita |
| `\forall x \in \mathbb{R}` | tal cual, el símbolo |
| `Sea $x_1 \in A$.` | tal cual, la fórmula |
| `El 50\% \& el resto` | `50% & el resto`, impreso |
| `El 50% del total` | ⚠️ **`El 50`** — el resto del renglón desaparece |

Para que aparezcan **impresos**, escribe la barra delante:

| Quieres ver | Escribe |
| --- | --- |
| `%` | `\%` |
| `&` | `\&` |
| `#` | `\#` |
| `_` | `\_` |
| `$` | `\$` |

**El `%` es el único que falla en silencio.** No da error: simplemente borra del PDF
todo lo que le siga en ese renglón. Los demás protestan al compilar, que es mejor.

> **El título del bloque y los datos de la cabecera son la excepción**: ésos sí se
> arreglan solos. Puedes escribir `50%` en el título de un teorema sin pensarlo. La
> regla de arriba vale para el campo «Contenido».

---

## 9. Cuando Overleaf da error

Estos son los casos más habituales y los que señala la comprobación previa.

### “Falta un trozo de texto en el PDF, pero no hay ningún error”

Un **`%`** suelto. Ha comentado el resto de su renglón. Busca el `%` en esa frase y
ponle la barra: `\%`.

Es el único fallo silencioso de todos, y por eso va el primero.

### Modo matemático

Si ves `Missing $ inserted`, comprueba si has usado fuera de una fórmula algo
que solo existe dentro, como **`_`** o **`^`**.

- Si querías el guion bajo impreso → `\_`.
- Si era un subíndice → rodéalo de `$…$`: `$x_1$`.

Comprueba también las parejas de delimitadores, como `$…$`, `$$…$$`,
`\(…\)` o `\[…\]`.

### Llaves y caracteres reservados

Cada `{` de un grupo necesita su `}`. Para que se impriman como texto, escribe
`\{` y `\}`. Escribe `\#` para un numeral impreso y `\&` para un signo
de unión en prosa. Dentro de un `tabular` o un `align`, usa `&` para separar
las columnas.

### `Undefined control sequence`

Overleaf no conoce ese comando. Dos motivos:

- **Está mal escrito.** `\mathbF{R}` en vez de `\mathbf{R}`. Overleaf te señala la línea.
- **Necesita un paquete que el documento no trae.** El documento incluye lo habitual
  de un curso de matemáticas —`amsmath`, `amssymb`, `amsthm`, español— y nada más. Si
  copiaste de un apunte que usaba `\mathscr`, TikZ o una macro propia de su autor,
  aquí no existe. Abre el gestor de paquetes antes de volver a exportar, o usa otro
  comando.

### Entornos desparejados

El error `\begin{...} ended by \end{...}` puede aparecer al pegar media tabla
o medio `align` desde otro documento. Comprueba que cada `\begin{X}` tenga su
`\end{X}` con el mismo nombre.

### Profundidad de listas y entornos

La comprobación señala el séptimo entorno anidado, contando los entornos que
abren los bloques y los que escribes con `\begin`. Si Overleaf indica que hay
demasiados niveles, reduce la anidación.

### `Missing \begin{document}` o el PDF sale casi vacío

Pegaste solo una parte del código. Vuelve a la aplicación, pulsa «Generar documento»,
«Copiar código», y en Overleaf **selecciona todo y bórralo** antes de pegar.

### Los acentos salen como símbolos raros

El archivo llegó en otra codificación. Lo más rápido: vuelve a copiar y pegar desde la
aplicación en un proyecto en blanco, en vez de subir un archivo.

---

### Si nada de esto encaja

Fíjate en el **número de línea** que da Overleaf y mira esa línea en el editor: casi
siempre el problema está ahí o en la anterior. Corrige el bloque de origen en la aplicación y vuelve a generar el archivo.

## Captura continua y recuperación

Ctrl+Intro (⌘+Intro en macOS) activa «Añadir bloque» o «Guardar cambios» desde
cualquier control del editor. Después de añadir, el foco vuelve a «Contenido»;
en imágenes pasa a «Archivo de imagen». Intro desde el título del bloque
pasa al contenido. La fila de acciones queda antes de la vista previa. La
explicación extensa está plegada en «Ayuda del contenido».

Las inserciones del tablero y las ediciones de listas conservan el historial
nativo de deshacer cuando el navegador admite insertText. La sesión se guarda
al editar y al ocultar o cerrar la pestaña, incluido el bloque sin incorporar.
Al volver, «Recuperar sesión» recupera ese trabajo y «Descartar» elimina la
oferta. «Guardar versión» conserva un punto de restauración independiente.

## Autocierre en Contenido

En «Preferencias de escritura», «Cerrar automáticamente llaves y delimitadores»
activa el cierre de llaves y fórmulas. Paréntesis y corchetes se completan solo
en matemáticas. `^` y `_` se escriben tal cual: `x^2 + y^2` queda como lo
tecleas. Si seleccionas texto en matemáticas, `^` y `_` lo envuelven como
exponente o subíndice. Para un grupo largo escribe `{`, que se cierra sola.
Las llaves envuelven la selección; un cierre ya pendiente se salta al teclearlo. Retroceso elimina un par automático vacío.
Intro tras una apertura de entorno añade su cierre salvo en listas y bibliografía.
Los comentarios, las teclas muertas y la composición conservan la escritura normal.

## Sugerencias, huecos y alias

Escribe una barra y al menos una letra en «Contenido». El menú propone hasta
ocho comandos según el texto, sus nombres en español y el uso reciente; a
igualdad, primero el más sencillo (`\frac` propone la fracción antes que las
derivadas). ↑ y ↓
cambian de opción; Intro, Tab o tocar una opción la insertan. Escape cierra el
menú sin borrar lo escrito. En prosa, aceptar matemáticas añade sus dólares.
Tras una apertura de entorno también se sugieren nombres.

Los fragmentos tienen huecos: Tab pasa al siguiente y después a la posición
final. Escape termina la sesión sin mover el cursor. La prioridad de Tab es:
menú, hueco, cierre pendiente (permitiendo espacios antes), alias y navegación
nativa. El asistente se limita a Contenido.

En «Mis alias», completa «Disparador», «Expansión» y «Modo del alias»; usa
«Guardar alias», «Editar alias» o «Borrar alias». «Cancelar alias» abandona la
edición. Los marcadores #1 a #9 definen huecos y #0 la posición final; sin
marcadores, cada par de llaves vacío es un hueco. Un signo de número literal
se escribe escapado. Los alias solo se expanden con Tab: RR da el conjunto de
reales; fr una fracción; pd una derivada parcial. Las tildes forman parte del
disparador, por lo que “lím” no activa “lim”.

«Restablecer alias predeterminados» repone la lista incluida. «Exportar configuración» descarga notas-latex-configuracion.json; «Importar configuración»
valida el archivo completo y pide confirmación antes de aplicar las partes incluidas. Las partes ausentes conservan tus valores actuales.
El historial de **Recientes** del tablero sigue siendo independiente.

## Comandos de tipo y plantillas

En Contenido vacío escribe / y el comando: /txt o /texto, /ec, /el, /def, /teo,
/prop, /dem, /ej, /nota, /lista o /vi, /enum o /num, /bib, /img. Puedes buscar
por nombre sin distinguir acentos. Escribe el título después de un espacio,
por ejemplo /teo Fubini. Intro o Tab aplica; Escape conserva lo escrito. Al
seleccionar imagen, el foco pasa a su archivo. «Demostración» usa proof: si
pones un título, reemplaza el encabezado habitual en el PDF.

El mismo menú ofrece teodem, ejres, limite, parcial, grad, lagrange, fubini,
polares, esfericas, taylor y preclase. Carga un paso cada vez: escribe en sus
huecos y confirma con Ctrl+Intro. El aviso de plantilla indica el siguiente
paso. «Omitir paso» omite el paso y sus descendientes; «Cancelar plantilla»
conserva lo que haya en el editor. Mover, borrar, duplicar, pegar o restaurar
cancela la cola y lo anuncia. Teorema y demostración se añaden como hermanos.

«Guardar como plantilla» guarda una rama entera, incluidas opciones de imagen,
con «Nombre de la plantilla» y «Comando». «Guardar plantilla» confirma.
En «Mis plantillas», «Renombrar plantilla» cambia nombre y comando, y
«Borrar plantilla» la retira. La exportación de configuración incluye esta lista.

## Macros del documento

En «Datos del documento», abre «Macros del documento». Escribe el «Nombre» sin
barra, el «Número de argumentos» (0 a 9) y la «Definición» literal en una sola
línea. Por ejemplo, R con cero argumentos y definición \mathbb{R}. Para abs,
un argumento y definición \left|#1\right|. La vista previa muestra una llamada
de ejemplo y los errores aparecen junto a cada campo. «Guardar macro» la
incorpora; «Editar macro», «Borrar macro» y «Cancelar macro» permiten gestionarla.

Las macros se guardan con el documento en las versiones del proyecto y las sesiones recuperables.
Se definen con newcommand en el preámbulo y encabezan las sugerencias al escribir.
«Usar como mis macros predeterminadas» guarda una copia para documentos nuevos
sin borrador ni sesión pendiente. La exportación de configuración incluye esas
macros predeterminadas; importarla no sustituye las de un documento en curso.

## Comandos que solo entiende KaTeX

Un error katex-only indica que la vista previa acepta un comando que el
preámbulo de LaTeX no define. Por ejemplo, sustituye \R por \mathbb{R}, \infin
por \infty, \isin por \in o define una macro del documento. Los avisos sobre
\empty y \th indican que tienen otro significado en LaTeX: usa \emptyset para
el conjunto vacío. Al borrar una macro se actualizan la vista previa y los avisos.

## Distribución y acciones de los bloques

En pantallas de al menos 75 rem, el editor queda a la izquierda y la estructura
a la derecha. El editor tiene desplazamiento propio para llegar a sus controles.
En pantallas menores se usa una sola columna. «Datos del documento» se puede
plegar; su resumen muestra el título, curso y fecha. Al restaurar un documento
con título queda plegado y el foco puede volver a su resumen.

Abre «Acciones» con Intro, un clic o un toque. También puedes mantener pulsada
la tarjeta. **Otras acciones** reúne copiar texto, anidar, sacar, guardar como
plantilla y convertir una bibliografía. «Atajos de teclado» incluye la prioridad de Tab,
Escape, navegación del menú, Retroceso y los comandos /.

## Barra de escritura en el teléfono

Con el teclado abierto, **Anterior** y **Siguiente** recorren los huecos del fragmento o mueven el cursor un comando, escape o grafema. **Símbolos** abre el tablero sobre la barra. Toca un símbolo para insertarlo, o **Cerrar** o Escape para recuperar la selección. **Añadir** guarda el bloque en curso. Las flechas recorren la barra con una sola parada de Tab.

## Menús contextuales

En el teléfono, toca **Menú** en la barra del pulgar para elegir una acción de texto, fórmula o imagen. Si la barra no está disponible, usa **Menú de contenido** en el editor. **Menú general** y **Menú del bloque** ofrecen las acciones de la estructura y de cada tarjeta. En Contenido, Menú o Mayús+F10 enfoca el primer sector. Usa flechas, Inicio, Fin e Intro. Escape vuelve un nivel. Una selección ocupa el primer argumento de un fragmento. **Ir a…** salta a otra sección. En preferencias puedes desactivar la vibración.

## Seleccionar sin arrastrar

Toca **Selección** y pulsa **Siguiente** para ampliar desde el cursor. En prosa puedes pasar de palabra a oración, párrafo y bloque. En una fórmula puedes alcanzar un argumento, un término, un miembro o la fórmula completa. **Anterior** recupera exactamente la selección previa. Abre **Menú** y elige **Fracción** para usarla como numerador. El cursor queda en el denominador. Volver a tocar **Selección** desactiva el modo.

### Tablas

Elige «Tabla» o escribe `/tab`. En «Tamaño de la tabla», escoge una medida
de la cuadrícula o escribe el número de filas y columnas. El tamaño inicial
es 3 × 3. Usa «Crear tabla» para empezar.

Toca una celda y edita en el campo debajo de la cuadrícula. Intro avanza a
la siguiente celda y puede añadir una fila al llegar al final. Tab y
Mayús+Tab recorren las celdas. Si el foco está en la cuadrícula, usa las
flechas y luego Intro para editar. Puedes pegar un rango copiado de una
hoja de cálculo desde la celda seleccionada.

En teléfono, «Acciones de tabla» abre el anillo de filas y columnas. En
portátil, las acciones están sobre la cuadrícula. Usa «Bordes» para cambiar
el estilo y «Encabezado» para marcar la primera fila. El título del bloque
se imprime como pie arriba de la tabla. Puedes referir la tabla desde otro
bloque, igual que una figura.

### Tablas de verdad

Abre «Tabla de verdad» en el menú de tipos o escribe **/verdad** en el
campo vacío. Escribe una fórmula por línea. Puedes usar letras como p y q,
subíndices, paréntesis y conectivos como ∧ o el comando `\land`.

Reordena las variables con las flechas y elige V/F o 1/0. La primera fila
de valores tiene todas las variables verdaderas. Si activas «Incluir subfórmulas»,
la tabla muestra sus resultados en orden de evaluación. Puedes usar hasta
cinco variables.

Pulsa «Crear tabla» para llevar el resultado al editor de celdas. Desde
«Regenerar» puedes volver a editar las fórmulas y opciones. La app pide
confirmación si cambiaste celdas a mano.

## Etiquetas y referencias cruzadas

En el anillo de texto, **Referir** abre el selector de bloques. También puedes
escribir `/ref` en el campo vacío. Busca por número, tipo, título o etiqueta y
elige uno o varios destinos. Si un bloque todavía no tiene etiqueta, el selector
se la asigna al insertar la referencia. Deshacer el cambio de estructura retira
juntas la etiqueta nueva y la referencia.

**Citar** abre la pestaña «Bibliografía». Elige varias entradas si quieres
citarlas juntas. Usa «Entre paréntesis» para agruparlas o «En la frase» para
integrar los autores en el texto. Escape cierra el selector y vuelve al
cursor desde el que lo abriste.


En un teorema, proposición, definición, ejemplo, nota, ecuación destacada o imagen, completa «Etiqueta» o pulsa «Proponer desde el título». El prefijo se muestra junto al campo. Identifica un único bloque y sigue siendo válido después de moverlo.

En «Contenido», escribe `\ref{` o `\eqref{` y elige el destino con un toque, Intro o Tab. **Referir** abre la misma lista desde el menú de texto. En prosa se añade el nombre del tipo cuando hace falta. Las ecuaciones se citan con `\eqref`. Si el menú omite el número, comprueba el PDF. En «Resultado», cada error se puede seguir hasta el bloque.

## Citas y bibliografía

1. Abre «Referencias del documento» en «Datos del documento». Puedes empezar una ficha en «Añadir o editar una referencia» o pulsar «Añadir las referencias del curso». El botón omite los libros que ya tengan la misma clave.
2. Escribe los «Autores», uno por línea, como `Stewart, J.`, y el «Año». Comprueba la «Clave» propuesta y completa «Título». «Edición» admite números a partir de 2. «Editorial», «Lugar» y «Enlace» son opcionales. «Texto libre» sustituye el formato de la ficha por tu propio LaTeX. APA necesita autores y año incluso con texto libre. Pulsa «Guardar referencia» o «Cancelar referencia».
3. En «Contenido», escribe `\citep{` y elige un libro, o abre **Citar** desde el menú de texto. **Entre paréntesis** inserta `\citep` y **En la frase** inserta `\citet`. Para indicar una página usa `\citep[p.~912]{stewart1994}`. Una coma permite buscar otro libro para la misma cita.
4. En «Estilo de citas» elige «IEEE» o «APA 7.ª edición». Al generar el documento, la bibliografía aparece al final. Activa «Incluir también las no citadas» para imprimir todas las fichas. En Overleaf, recompila para resolver las citas.
5. «Editar referencia» permite corregir la ficha. Si el documento ya usa la clave, el campo indica por qué está bloqueado. «Eliminar referencia» indica cuántas citas quedarían rotas y pide confirmación. En «Resultado» se puede abrir el bloque o la ficha que necesita corrección.

En un bloque «Bibliografía (IEEE)», abre «Acciones», entra en **Otras acciones** y pulsa «Convertir en referencias del documento». Cada línea conserva su LaTeX y su clave `ref1`, `ref2`… Si una clave ya está ocupada, el aviso la identifica. Se puede deshacer la conversión con «Deshacer cambio de estructura».

«Guardar como referencias del curso» sustituye el catálogo que ofrece el botón de añadir. La configuración portátil traslada ese catálogo entre dispositivos. «Guardar versión» y «Exportar proyecto» conservan las referencias y el estilo del documento.

### Barra del pulgar

La barra muestra **Menú**, **Símbolos**, tu acción personal y **Añadir** o **Guardar**.
Los controles del cursor y la selección aparecen al enfocar «Contenido». Si la
barra no está disponible, puedes añadir un bloque desde el formulario.

En el teléfono, Anterior y Siguiente recorren los huecos de un fragmento y después las unidades de LaTeX. El botón central muestra el modo. Toca ⌶ para activar la selección por alcance, ↔ para volver al cursor o ≡ para cerrar las sugerencias. Con la lista abierta, las dos flechas recorren las opciones. Por defecto, ★ Deshacer ejecuta **Deshacer texto**. El menú general ofrece «Deshacer cambio de estructura» y «Rehacer cambio de estructura». Si le asignas una acción, el botón se habilita en los contextos de esa acción.

Puedes arrastrar horizontalmente en el grupo de las tres teclas para avanzar o retroceder un paso por cada 28 px. Cada toque en una flecha hace un paso. Mantener Siguiente activa la selección y la amplía una vez. La misma operación se hace tocando el modo y después Siguiente. Con el teclado, recorre la barra con flechas y activa el botón con Intro.

Toca Símbolos para abrir la hoja. Desliza las categorías para elegir una y toca un símbolo en la rejilla. Buscar abre el campo de búsqueda. También puedes arrastrar desde Símbolos hasta una categoría y levantar el dedo para abrirla. A menos de 360 px, las acciones de menú y símbolos muestran solo el icono. La acción personal y el botón para añadir o guardar conservan sus rótulos.

### Tipo y título en la pantalla táctil

Toca el chip con el tipo actual junto a Nuevo bloque para elegir entre siete tipos. También puedes arrastrar desde el chip hacia una opción y soltar. Más… abre el selector completo. Con teclado, usa Intro en el chip y las flechas e Intro en el anillo. Cambiar el tipo desde el chip conserva el contenido en edición.

Toca ＋ Título para escribir el título opcional, o ＋ Pie en una figura. La acción Título del menú de texto abre el mismo campo. En el escritorio el selector y el campo de título permanecen visibles.

### Acciones de una tarjeta

En el teléfono, ✎ edita, ↳ prepara un hijo en un contenedor y ⋯ abre las acciones de la tarjeta. También puedes mantener pulsada la tarjeta y arrastrar hasta una de las ocho posiciones. Con teclado, enfoca ⋯ y pulsa Intro. Subir está arriba y Bajar abajo. Las acciones deshabilitadas conservan su sitio. Pegar dentro incorpora una copia de la bandeja como hijo del bloque. Ver todo despliega las vistas de más de tres líneas. La ayuda se abre con Cómo funciona la estructura.

### Paneles del teléfono

Usa Escribir para editar, Estructura para ordenar los bloques, Documento para los datos y el código, y Más para las versiones y preferencias. La barra superior permanece visible. Con el foco en sus pestañas, usa las flechas, Inicio o Fin. Cada panel recuerda dónde estabas al desplazarte. En Estructura, usa «Menú general»; en Documento y Más, usa ✥. Ir a… cambia a la pestaña de destino. El botón Editar de una tarjeta vuelve a Escribir.

La vista matemática empieza plegada en el teléfono. Toca su resumen para abrirla. La aplicación recuerda la elección en ese navegador. Al salir de Documento, los datos se pliegan si ya tienen título.

La configuración portátil v2 acepta también archivos v1. Al importar se comprueba cada parte antes de confirmar. Las partes ausentes conservan los ajustes del dispositivo y la aplicación avisa si omite una parte desconocida.

### Diseñar un menú personal

Abre **Más → Preferencias de escritura → Mis menús**. Elige un contexto como Fórmula para sustituir su anillo, o **Nuevo anillo** para crear uno independiente. Ponle nombre y toca una de las ocho posiciones del dibujo. Con teclado, llega a la posición con Tab e Intro, y recorre las pestañas de la hoja con las flechas.

Puedes insertar un fragmento con huecos, buscar un símbolo, escoger una acción o crear un submenú. En **Submenú** también puedes enlazar otro anillo. El aviso de vista previa permite guardar comandos propios que KaTeX desconoce. Guarda la posición y elige un anillo o acción en **Asignar Mi botón**. Para cambiar el orden, abre la posición y usa **Intercambiar con…**. Con un puntero también puedes arrastrarla sobre su destino. **Restaurar esta posición** recupera el sector original. **Restaurar el menú** devuelve el contexto a su disposición inicial.

Los anillos se incluyen en **Exportar configuración**. Las posiciones se conservan al utilizar un anillo o trasladarlo a otro navegador.

### Recorrer una lista al escribir

Al escribir `/`, `\`, `\ref{` o `\citep{`, desliza el dedo por las opciones. También puedes usar ◀ y ▶, o las flechas del teclado. Tocar una opción o pulsar Intro la acepta. El centro ≡ o Escape cierra la lista y deja el cursor en Contenido. En **Estructura → ⋯ → Mover…**, recorre los destinos con el dedo o las flechas, elige uno y pulsa **Mover bloque**.

### Consultar un fallo en el teléfono

El primer error de la sesión muestra **Copiar informe**. También puedes abrir **Más → Informe de errores** para leer o copiar los veinte errores más recientes de este navegador. Cada entrada indica la fecha, el panel o menú abierto, el mensaje y hasta tres líneas de la pila. **Borrar informe** elimina las entradas de este navegador. El informe solo sale del dispositivo si lo copias y decides compartirlo.

## Espacio de trabajo

Empieza a escribir en «Contenido». En el portátil, **Escribir** reúne el editor y la estructura. **Documento**
lleva al título de la nota. Bajo **Más** están las preferencias, el informe de
errores y los atajos. «Exportar» despliega los comandos sin abandonar la nota.
En «Resultado» puedes abrir «Código LaTeX» para consultar el resultado, y
«Versiones y copias del proyecto»
para restaurar versiones o trasladar documentos. Cada vista conserva su desplazamiento y puedes volver a la
edición en curso. Con el foco en una pestaña, las flechas recorren las pestañas. Pulsa Intro para abrir la vista.
Abre «Etiqueta del bloque» para editar una etiqueta o proponerla desde el título.
En pantallas amplias, «Concentración», «Estructura» y «Vista previa» están
directamente en la barra de escritura. El fondo de color indica qué modos
están activos. Puedes abrir Estructura o Vista previa sin salir antes de Concentración.
Abre «Vista previa» en el portátil, o «Vista previa de las matemáticas» debajo de
«Contenido» en el teléfono, para ver las fórmulas del bloque con KaTeX. En ventanas estrechas, las pestañas se adaptan al ancho
aunque se use un ratón.

Desde 64 rem con puntero fino, la barra superior fija reúne el título, el
estado de la sesión y los controles del espacio de trabajo. El editor y la
estructura se desplazan por separado. Los avisos de las acciones aparecen abajo
a la derecha durante unos cuatro segundos.

En ese espacio de trabajo, el destino aparece junto a «Nuevo bloque». «Tipo de
bloque» y «Título del bloque (opcional)» comparten una fila. Al elegir una lista,
abre «Ayuda de la lista» junto a «Contenido» para consultar la sangría y el
ejemplo. La fila de acciones se queda visible al desplazarte por el editor y
muestra el atajo junto a «Añadir bloque» o «Guardar cambios». Debajo está
«Símbolos matemáticos». En «Concentración», «Contenido» ocupa al menos el 60 %
de la altura de la ventana.

En «Estructura actual», abre «Buscar y organizar» para cambiar «Vista» entre «Esquema» y «Tarjetas», o deshacer y rehacer cambios de estructura.
«Buscar bloques» filtra por tipo, título y contenido. Cada resultado conserva
la ruta de sus antecesores. Usa los controles de plegado de las ramas para
ocultar o mostrar sus descendientes. La vista y los estados de las ramas se
recuerdan en este navegador.

Desde 64 rem con puntero fino, la vista de tarjeta ocupa hasta dos líneas
de contenido. «Ver todo» aparece a su lado cuando hay más contenido. Haz
clic en el cuerpo de la tarjeta para editar o llega a «Editar» con Tab. La
fila con «Editar», «Añadir dentro» y «Acciones» aparece al pasar el
puntero o al enfocar un control de la tarjeta. Al editar, guardar o
cancelar, la estructura desplaza su propia columna para mostrar la tarjeta.

En «Símbolos matemáticos», activa «Editar favoritos» y elige los símbolos que
quieras guardar. Desactívalo para volver a insertar símbolos y abre **Favoritos**
para acceder a los seleccionados. **Recientes** muestra las últimas inserciones.

El estado del editor indica cuándo hay cambios pendientes, cuándo la sesión
se guardó en este navegador y cuándo falló el guardado. «Guardar versión»
crea una instantánea explícita. El proyecto JSON conserva el documento
editable y el archivo .tex sirve para compilar.

En el teléfono, la pestaña Estructura muestra el número total de bloques. Al añadir, actualizar o generar, la confirmación aparece unos segundos sobre la barra. Al elegir un tipo en el menú se anuncia su nombre. La recuperación indica si se recuperó también el borrador en curso. Si falla el guardado de sesión, usa «Guardar versión» o exporta el proyecto.

Al abrir la página aparece **Cargando editor…**. Cuando aparece **Editor listo.**, puedes usar la barra del pulgar y «Añadir bloque».

En el teléfono, ★ muestra la acción o el anillo asignado, inicialmente **Deshacer**. Al editar una tarjeta, el foco llega al contenido o al archivo de imagen. La barra ofrece **Guardar**. Después, usa «Volver a la estructura» para reencontrar la tarjeta. En una estructura vacía, «Escribir» abre el editor. Al abrir un menú radial, el foco entra en el primer sector y Escape lo devuelve al origen.


### Gestor de paquetes

Pulsa «Exportar» y elige «Gestionar paquetes». Busca `cleveref`, activa su interruptor
y marca las opciones que quieras. Puedes escribir `\cref{teo:uno,teo:dos}`
para agrupar destinos o `\crefrange{teo:uno}{teo:tres}` para indicar un rango.
La sugerencia indica cuándo activará el paquete al aceptarla. La revisión del
bloque ofrece el mismo acceso si escribes un comando que requiere un paquete.

En **Añadir paquete propio**, indica el nombre del estilo sin extensión y pon
cada opción en una línea. Los .sty importados se incrustan en el .tex. Guárdalos
como predeterminados para copiarlos a los documentos nuevos y reutilizarlos en
la biblioteca de la configuración portátil.

En **Problemas de compilación**, pega el registro desde Overleaf. Los diagnósticos
reconocidos ofrecen acceso al paquete y, cuando la línea coincide con el código
generado, al bloque. **Descargar .tex en modo seguro** conserva los paquetes
básicos y los condicionales.


## Gráficos TikZ

Elige «Gráfico TikZ» o escribe `/tikz` en un campo vacío. Escribe el entorno
`tikzpicture` completo en «Contenido». El título del bloque es el pie y puedes
añadir una etiqueta `fig:`. En «Disposición y bibliotecas TikZ» configura la
caja, el flotante y las bibliotecas. Una caja angosta no reduce la escala del
código libre; ajusta sus unidades dentro del entorno.

Autoriza **tikz** en «Gestionar paquetes». Autoriza también **pgfplots**
si usas un eje o declaras una de sus bibliotecas. La comprobación previa
indica lo que falta. El archivo normal y el proyecto de Overleaf conservan
la figura; la descarga en modo seguro queda bloqueada.

En «Modo de gráfico», también puedes elegir «Plantilla». El selector
«Plantilla de gráfico» ofrece funciones (una por línea, hasta cuatro), región
hasta el eje x, tangente con pendiente explícita, vectores entre dos puntos
polígono, círculos, superficies y curvas paramétricas 3D. En «Límites y parámetros del gráfico» ajusta el encuadre y, según
la plantilla, el intervalo o la tangente.

Escribe multiplicaciones con `*`; `^` se agrupa de derecha a izquierda y
`-x^2` significa `-(x^2)`. `sin`, `cos` y `tan` usan radianes; `log` es
natural. También se admiten `sqrt`, `abs`, `exp`, `pi` y `e`. El muestreo
separa tramos no finitos y discontinuidades detectadas, pero no demuestra
continuidad. Con «Ver gráfico» saltas a la vista SVG orientativa. Revisa el PDF.

En «Código TikZ generado», usa «Copiar TikZ» para llevar el entorno a otro
documento o «Convertir a TikZ libre» para editarlo directamente aquí. El
cambio pide confirmación y se puede revertir con el historial de estructura.
Pegar código libre no reconstruye los parámetros.

Para ejemplos de círculos, superficies, planos tangentes y curvas 3D,
consulta la [guía breve de gráficos TikZ](tikz/GUIA.md).
