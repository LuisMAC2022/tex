# Inventario de pruebas

> Archivo **generado**. No se edita a mano: `npm run inventario`.
> Su versión de referencia es la suite; si discrepan, manda la suite.
> `tests/documentacion.test.js` comprueba que esté al día.

## `tests/actions.test.js` — 3 pruebas

- los identificadores de acciones son únicos y todo control remite a un contexto conocido
- el contexto de acción distingue tarjeta, documento, imagen, texto y matemáticas
- el menú del bloque conserva sus ocho posiciones cuando cambian los sectores habilitados

## `tests/anclas.test.js` — 5 pruebas

- decisiones/ declara un status válido en cada entrada
- ningún bloque @decision quedó sin bendecir
- cada bloque @decision sigue anclado a su tramo de código
- cada decisión citada en el código existe en decisiones/
- ningún código vivo se apoya en una decisión reemplazada

## `tests/arquitectura.test.js` — 2 pruebas

- app.js no supera su presupuesto de bytes
- cada script propio se carga en index.html y lo revisa check:js

## `tests/block-tree.test.js` — 47 pruebas

- la ausencia de children equivale a una lista vacía y el estado plano sigue siendo válido
- solo los tipos declarados como contenedores admiten hijos
- los hijos de un tipo que no los admite se conservan como hermanos, no se pierden
- la normalización sanea datos corruptos a cualquier profundidad sin lanzar
- una ruta identifica el nodo y sobrevive a hermanos con el mismo texto
- insertar admite raíz, hijo y posición concreta, y devuelve la ruta creada
- actualizar conserva la descendencia y rechaza un tipo que no la admite
- eliminar retira el nodo con toda su descendencia
- mover se limita a los hermanos y nunca cambia de nivel
- una operación inválida devuelve null y deja el árbol intacto
- las operaciones son puras: devuelven un árbol nuevo
- el recorrido aporta ruta, nivel, padre y número de hermanos
- los hijos de un entorno se emiten antes de su \end, en orden
- la anidación de tres niveles conserva el orden y cierra cada entorno
- los hijos de un bloque de texto se emiten tras su contenido, como nodos propios
- el contenido del padre no absorbe a sus hijos y un padre vacío no rompe la salida
- una fórmula no anida: unos hijos heredados se emiten tras el cierre, nunca dentro
- el documento combina matemática mixta y anidación en un mismo bloque
- un borrador plano de la versión 1 se migra sin reescribirlo a mano
- un borrador del esquema nuevo se restaura con su árbol completo
- un borrador corrupto o de una versión futura se rechaza sin lanzar
- una anidación mal formada se sanea en lugar de romper la restauración
- duplicar una hoja la coloca inmediatamente después, en el mismo nivel
- duplicar una rama de tres niveles conserva el orden exacto de toda la rama
- la copia es profunda: editar o eliminar una rama no toca a la otra
- duplicar por una ruta inválida devuelve null y no muta el árbol
- el duplicado de un bloque generado produce la misma salida dos veces
- copiar entrega un bloque suelto e independiente, y cada pegado es otro más
- copiar sanea lo que entra y rechaza lo que no es un bloque
- guardar y restaurar después de duplicar mantiene ambas ramas
- anidar coloca la rama al final de los hijos del hermano anterior y conserva su identidad
- sacar coloca toda la rama inmediatamente después del padre en la raíz o entre otros hijos
- anidar y sacar permiten texto sin título dentro de un entorno
- anidar y sacar explican por qué un movimiento es inválido sin modificar el árbol
- mover a otro padre rechaza rutas inexistentes, ciclos y destinos sin hijos
- mover una rama ajusta la ruta profunda de un destino desplazado y conserva sus hijos
- al mover entre ramas solo se ajusta el índice de un hermano del origen
- mover a la raíz elige por ruta entre hermanos idénticos
- mover al mismo padre reordena entre hermanos como subir y bajar
- mover un bloque a un teorema emite su contenido literal dentro del entorno
- las opciones de imagen sobreviven a duplicar, copiar, pegar y restaurar la versión 2
- editar normaliza las opciones de imagen y las descarta al cambiar a otro tipo
- restaurar listas antiguas de ambas versiones mantiene los prefijos literales y la lista plana
- listas nuevas y antiguas conservan su propio formato al copiar, duplicar, mover, guardar y restaurar
- una sesión vacía no borra el autoguardado y el bloque en curso cuenta como trabajo
- la fecha inicial es la local del día, con ceros, no la UTC
- la migración del borrador completa las opciones de numeración

## `tests/completion.test.js` — 12 pruebas

- los fragmentos ordenan marcadores numéricos, preservan escapes y encuentran llaves vacías
- los huecos permanecen estables al escribir y Tab termina en la posición final
- aceptar matemáticas en prosa envuelve el fragmento y registra su cierre pendiente
- el ranking usa el catálogo real, acentos, cuatro niveles y desempates deterministas
- sin historial, el comando más corto encabeza las sugerencias del mismo nivel
- el uso decae por semanas, se limita a 300 y descarta datos corruptos
- solo una barra sin escapar y letras abren sugerencias, también los nombres de entorno
- los alias solo coinciden con un token Unicode completo que no sea un comando
- los alias predeterminados son válidos y no invaden palabras cortas del español
- la configuración se valida completa antes de aplicar cambios
- completar un entorno descarta el cierre consumido y conserva los pares exteriores
- la lista de sugerencias queda junto al cursor y por encima de la barra y el teclado

## `tests/config-parts.test.js` — 3 pruebas

- el archivo v1 exportado por el navegador migra sin pérdida e intercambia cada parte
- una parte ausente conserva el valor local y una desconocida produce un aviso
- los errores señalan la parte y el campo sin aplicar valores inválidos

## `tests/content-check.test.js` — 14 pruebas

- detecta llaves desparejadas y respeta las escapadas
- detecta los cuatro delimitadores matemáticos sin pareja
- las parejas matemáticas de listas y bibliografías se cierran dentro de cada elemento
- detecta entornos abiertos, cierres sueltos y cierres con otro nombre
- el porcentaje sin escapar es un aviso y el resto de su línea se ignora
- detecta guiones bajos y circunflejos fuera del modo matemático
- detecta el signo & fuera de matemáticas y tablas
- detecta un signo # suelto y respeta el signo escapado y un parámetro
- señala el séptimo entorno literal y respeta seis niveles
- la profundidad de un entorno literal suma los niveles efectivos de su elemento
- conserva la posición de un entorno literal en un elemento recortado
- cuenta los entornos emitidos por el árbol y omite ancestros de texto
- agrupa por ruta y ordena avisos por línea y columna en español
- el estado de referencia no produce avisos y una ruta de imagen se revisa aparte

## `tests/content-literal.test.js` — 8 pruebas

- la barra invertida y las llaves se conservan en todo tipo de prosa
- un elemento de lista conserva comandos, llaves y llaves sueltas
- ningún carácter reservado se escapa en el contenido
- una tabla o un align pegados desde otro documento no se corrompen
- la matemática delimitada sigue intacta, incluida la que no cierra
- los bloques matemáticos no cambian de comportamiento
- los metadatos y los títulos conservan el escapado completo, barra y llaves incluidas
- el contenido se emite igual dentro de un bloque anidado

## `tests/cross-references.test.js` — 6 pruebas

- las etiquetas de bloque son únicas en todo el árbol
- la normalización y la propuesta de etiqueta usan prefijos, acentos y sufijos libres
- las etiquetas se emiten tras el título y solo numeran ecuaciones etiquetadas
- los contadores siguen la emisión de entornos, ecuaciones y figuras flotantes o anidadas
- las sugerencias de referencia respetan el contexto, la palabra previa y los cierres
- la comprobación de etiquetas localiza referencias rotas, duplicadas y de tipo incorrecto

## `tests/descarga-local.test.js` — 1 pruebas

- la descarga local regenera el documento y conserva sus bytes UTF-8 sin transporte externo

## `tests/document-library.test.js` — 7 pruebas

- la biblioteca guarda el documento que se deja y la selección con una sola escritura
- la cuota y las pestañas desactualizadas no descartan ni pisan un documento
- la adopción conserva el autosave antiguo y no elige entre borradores incompatibles
- una nota de formato futuro no se reescribe al abrir otra y conserva sus campos
- importar en otra nota no duplica identificadores de bloques de la biblioteca
- el editor todavía vacío no sobrescribe la nota mientras se está abriendo
- un bloque con datos desconocidos se conserva sin normalizarlo a escondidas

## `tests/documentacion.test.js` — 4 pruebas

- docs/pruebas.md está al día respecto de la suite
- ningún enlace de la documentación apunta a un archivo inexistente
- ningún índice apunta a una sección que ya no existe
- cada rótulo que citan las guías sigue existiendo en la interfaz

## `tests/editing-assist.test.js` — 14 pruebas

- el contexto matemático incluye aperturas incompletas, escapes, entornos y comentarios
- autocierra llaves literales y escapadas, delimitadores y left en su contexto
- el autocierre respeta prosa, comentarios, escapes y el carácter siguiente
- un segundo dólar convierte un par vacío en fórmula destacada y el siguiente salta
- los exponentes y subíndices escritos de corrido no abren llaves
- ^ y _ envuelven la selección como exponente o subíndice
- el autocierre envuelve selecciones y conserva el texto seleccionado
- las dobles barras de un salto no abren delimitador matemático en prosa
- el guion literal de lista se escribe con llaves automáticas y salto del cierre
- los cierres conservan su distancia, se validan y se descartan al salir
- Retroceso elimina un par vacío pendiente y no toca un par con contenido
- Intro completa entornos con argumentos y no actúa en listas, bibliografía ni pares cerrados
- Anterior recorre los huecos después de escribir en dos argumentos
- el cursor recorre comandos, escapes y grafemas completos y respeta los comentarios

## `tests/error-report.test.js` — 2 pruebas

- el informe conserva veinte errores, tres líneas de pila y los más recientes primero
- acepta rechazos sin pila, un valor ilegible y un almacén antiguo ilegible

## `tests/generator.test.js` — 40 pruebas

- los metadatos y los títulos escapan todos los caracteres reservados
- el contenido de un bloque no recibe ningún escape
- normaliza CRLF y CR
- omite los bloques vacíos y no genera portada sin título
- preserva ecuaciones multilínea sin escapar
- conserva párrafos y no toca el texto
- el ejemplo genera exactamente el archivo de referencia
- el nombre descargable es portable y tiene alternativa
- la tabla declara los tipos del temario en el orden de la interfaz
- un tipo desconocido no rompe la generación y cae en texto
- el bloque nota usa su propio entorno
- el preámbulo deriva un \newtheorem por cada tipo declarado
- el preámbulo conserva el núcleo y solo añade paquetes autorizados
- no repite \theoremstyle al agrupar entornos del mismo estilo
- el documento es autocontenido y no lleva sobre de reimportación
- las opciones de index.html coinciden con la tabla de tipos
- una proposición usa su entorno, con y sin título
- una proposición escapa su título, conserva su contenido y omite el cuerpo vacío
- la proposición se declara con contador propio, junto a los entornos de estilo plain
- una proposición se combina con fórmulas en línea y destacadas
- la matemática en línea se conserva literalmente y en una sola línea
- las listas toman un elemento por línea y conservan su texto
- una lista anidada cierra sus subniveles antes de emitir los bloques hijos
- la profundidad de lista sigue los entornos abiertos al atravesar bloques de texto y teoremas
- una lista completamente recortada conserva sus elementos y sus bloques hijos
- la bibliografía genera claves predecibles y conserva literalmente cada referencia
- la bibliografía admite una referencia y omite el entorno vacío
- la bibliografía recorta líneas y ajusta el ancho para diez o más referencias
- una imagen conserva la ruta literal y escapa el pie de figura
- una imagen sin opciones ni pie usa el ancho por defecto y omite los campos vacíos
- la imagen ordena los límites de escala antes del giro y admite alineación lateral
- una imagen anidada en un teorema permanece junto al texto y usa un pie como párrafo
- una imagen a la derecha en una lista acota su alineación y no abre un flotante
- una imagen con etiqueta y sin pie establece la referencia de figura
- los hijos de una imagen con ruta vacía se emiten aunque se omita la imagen
- Demostración usa proof predefinido y su título opcional sin redeclararlo
- hyperref se carga al final de la lista blanca únicamente con enlaces activos en el contenido
- los comandos y títulos emitidos coinciden en orden con el esquema
- el preámbulo emite la profundidad y el contador padre solo cuando se configuran
- buildDocument ensambla partes y conserva el cuerpo literal

## `tests/graphics.test.js` — 11 pruebas

- el bloque TikZ conserva código, bibliotecas, etiqueta y posición en el mapa
- un gráfico no flota dentro de un teorema y comparte numeración con imágenes
- migrar un documento v10 no altera su TeX; las copias del gráfico son profundas
- los paquetes faltantes y bibliotecas inválidas bloquean exportación desde el editor
- el parser respeta precedencia, potencia asociativa, radianes y logaritmo natural
- la geometría corta polos y no interpola al otro lado del dominio
- las cinco plantillas producen geometría finita y TeX sin copiar la expresión
- círculos: centro, radio y escala uniforme pasan a TikZ sin deformación
- la superficie calcula ambos ejes, limita la malla y no une caras a través de un polo
- la curva 3D valida tres expresiones en t y conserva la cámara al generar
- el plano tangente pasa por f(x,y), respeta las parciales y se recorta en z

## `tests/identificadores.test.js` — 3 pruebas

- los identificadores de bloque son únicos en todo el árbol
- los borradores anteriores migran al esquema vigente y conservan su identidad al volver a abrir
- los identificadores del estado de ejemplo no alteran un byte de LaTeX

## `tests/image-options.test.js` — 5 pruebas

- las opciones de imagen tienen valores por defecto sin altura ni etiqueta
- las opciones de imagen redondean y limitan los valores numéricos
- las opciones de imagen sanean alineación, posición y etiqueta de forma idempotente
- los avisos de ruta distinguen espacios, mayúsculas y formatos incompatibles
- avisa si el nombre contiene caracteres reservados de LaTeX

## `tests/interfaz-acciones.test.js` — 2 pruebas

- cada acción del catálogo tiene un manejador en la página
- el pulgar y el menú general anuncian qué historial deshacen

## `tests/interfaz-archivos-referenciados.test.js` — 1 pruebas

- al generar el ejemplo con una imagen aparecen las rutas y sus enlaces a la estructura

## `tests/interfaz-atajos-exportacion.test.js` — 7 pruebas

- la paleta filtra, conserva los nombres accesibles y devuelve el foco al cerrar
- descargar y copiar por teclado o clic producen los mismos bytes sin alterar el borrador
- los atajos ceden ante modales, símbolos, anillo, un evento consumido o un botón desactivado
- los atajos con Opción en Mac reutilizan el envío de Overleaf y la descarga segura
- en 320 px las pistas no ocupan espacio y Generar documento conserva su pista
- la exportación sin título conserva el editor y omite la portada
- Exportar se despliega en Escribir sin guardar ni perder el borrador

## `tests/interfaz-avisos-moviles.test.js` — 1 pruebas

- añadir muestra la confirmación encima de la barra y actualiza el contador accesible

## `tests/interfaz-barra.test.js` — 5 pruebas

- la barra alterna cursor, selección y sugerencias conservando el foco
- Mi botón deshace el texto y a 320 píxeles los siete objetivos caben
- arrastrar navega por unidades y mantener Siguiente amplía una vez
- arrastrar desde Símbolos elige la categoría que abre la hoja
- el teléfono reserva la fila del menú solo cuando la barra está inactiva

## `tests/interfaz-biblioteca.test.js` — 3 pruebas

- cambiar de documento y recargar conservan los bloques y el borrador
- la biblioteca conserva la sesión heredada y muestra solo las versiones de la nota abierta
- la exportación sin título funciona desde la biblioteca sin crear una versión automática

## `tests/interfaz-carga-movil.test.js` — 1 pruebas

- el editor anuncia la carga y habilita las acciones al terminar

## `tests/interfaz-configuracion.test.js` — 1 pruebas

- importar una parte conserva los alias y avisa de una parte desconocida

## `tests/interfaz-contextual.test.js` — 3 pruebas

- la barra de escritura mantiene visibles los tres modos y colorea solo los activos
- Resultado conserva código y copias sin mostrar los comandos hasta abrir la paleta
- la barra táctil muestra el cursor al escribir y devuelve Añadir al formulario si queda inactiva

## `tests/interfaz-editor.test.js` — 3 pruebas

- Añadir bloque y Ctrl+Intro conservan el orden, el LaTeX y el foco de captura
- editar, cancelar y guardar respetan el texto del bloque original
- los cambios de tipo muestran las ayudas y los campos de figura llegan al documento

## `tests/interfaz-escritura.test.js` — 4 pruebas

- el autocierre y Tab completan delimitadores, alias y huecos sucesivos
- la lista de barra diagonal selecciona un tipo y actualiza el formulario
- las sugerencias de referencias y citas insertan los destinos del documento
- Selección amplía y reduce el alcance y la hoja de símbolos devuelve el foco

## `tests/interfaz-espacio.test.js` — 4 pruebas

- el esquema localiza y edita un bloque entre cincuenta y recuerda su vista
- plegar una rama conserva su estado y buscar un hijo muestra su ruta
- el modo de concentración y los paneles estrechos conservan borrador y selección
- una integral doble marcada como favorita se inserta desde la hoja táctil

## `tests/interfaz-estructura.test.js` — 6 pruebas

- editar y añadir dentro sitúan el foco en el tipo y conservan el nivel de los hijos
- duplicar, subir y bajar conservan la identidad visible y el foco de la acción
- anidar y sacar anuncian la numeración y mantienen el foco en el botón de la nueva ruta
- copiar y pegar usan la bandeja y el foco pasa a la copia
- eliminar un padre pide confirmación, mueve el foco y permite deshacer y rehacer
- Datos renumera tarjetas y Esquema y recupera los ajustes del documento

## `tests/interfaz-exportacion-movil.test.js` — 2 pruebas

- Exportar queda en la barra móvil y descarga sin abandonar Escribir
- Vista previa abre el borrador en el portátil

## `tests/interfaz-foco-movil.test.js` — 1 pruebas

- editar permite guardar y volver a la misma tarjeta, y el menú táctil recibe el foco

## `tests/interfaz-fusion.test.js` — 2 pruebas

- el ejemplo fusiona dos ediciones y descarga un proyecto sin alterar la nota abierta
- mis tres archivos JSON usan el mismo flujo, con validación por identidad

## `tests/interfaz-graficos.test.js` — 5 pruebas

- TikZ libre: alta, advertencia y descarga con autorización
- plantillas: SVG local, conversión confirmada y deshacer recuperan parámetros
- plantillas en teléfono: un error no borra el borrador y una figura se puede reeditar
- el teléfono reabre una superficie con cámara, malla y plano tangente
- círculos muestran SVG circular y generan radio y relleno exactos

## `tests/interfaz-informe.test.js` — 2 pruebas

- un error real ofrece copiar el informe y Más permite consultarlo y borrarlo
- una promesa rechazada se registra en la misma sesión y conserva un único aviso

## `tests/interfaz-listas-tactiles.test.js` — 4 pruebas

- la lista de barra diagonal se desplaza con el dedo y se recorre con la barra
- la lista de referencias se desplaza con el dedo y se recorre con la barra
- la lista de citas se desplaza con el dedo y se recorre con la barra
- Mover bloque permite recorrer destinos con el dedo y trasladar al elegido

## `tests/interfaz-medicion-movil.test.js` — 3 pruebas

- el diagnóstico mide cuatro pestañas y Exportar sin duplicar el menú de Estructura
- la navegación cabe a tamaño normal y permite alcanzar cada destino con texto grande
- la hoja táctil presenta dos filas completas y conserva la selección al insertar

## `tests/interfaz-menus-personales.test.js` — 4 pruebas

- un anillo de fórmula, Mi botón y el intercambio conservan las posiciones
- el editor intercambia posiciones sin arrastrar y permite restaurar el menú
- el submenú admite un enlace a otro anillo y el aviso de KaTeX permite guardar
- Mi botón habilita una acción de imagen solo en su contexto

## `tests/interfaz-menus.test.js` — 5 pruebas

- la barra abre texto, fórmula e imagen y Menú general abre acciones generales
- mantener una tarjeta abre sus acciones y mantener la estructura vacía abre el menú general
- clic derecho y Mayús+F10 abren el anillo y Griegas inserta el símbolo elegido
- el arrastre desde Menú envuelve la selección en el primer argumento
- un segundo dedo cancela el anillo antes de aplicar una acción

## `tests/interfaz-overleaf.test.js` — 4 pruebas

- el vínculo válido se desactiva sin conexión y la descarga utiliza el nombre vinculado
- el proyecto JSON y la recuperación conservan el vínculo propio de cada documento
- resolver el conflicto de Overleaf conserva la otra copia como respaldo
- revisar un cambio de Overleaf indica el bloque y permite volver a su tarjeta

## `tests/interfaz-paneles.test.js` — 3 pruebas

- las cuatro pestañas alternan con flechas, Inicio y Fin y recuerdan la vista matemática
- Ir a, el editor de una tarjeta y los avisos revelan y enfocan su destino
- los cuatro paneles caben en dos pantallas con cinco bloques de una línea

## `tests/interfaz-paquetes.test.js` — 2 pruebas

- el diálogo de paquetes conserva el foco y cabe en escritorio, tableta y teléfono
- cleveref conserva las opciones en recarga, versiones y proyecto

## `tests/interfaz-portatil.test.js` — 8 pruebas

- medidas de referencia del portátil con veinticinco párrafos
- la estructura queda a la izquierda y el editor conserva su ancho máximo
- Revisión y Contenido se ven juntos con veinticinco bloques
- Revisión pasa al editor por debajo de 80 rem y conserva su estado al redimensionar
- Contenido y Añadir bloque caben a 1366 × 768 sin desplazar el editor
- las tarjetas compactas permiten editar con ratón y teclado sin desplazar la página
- Ver todo aparece con el recorte de dos líneas y Esquema conserva la edición
- las vistas generan el documento y conservan la edición, Deshacer y el desplazamiento

## `tests/interfaz-recursos-moviles.test.js` — 1 pruebas

- la carga móvil encuentra el icono y precarga las dos fuentes locales de KaTeX

## `tests/interfaz-selector-referencias.test.js` — 1 pruebas

- el selector vuelve al cursor e inserta y deshace la etiqueta con la referencia

## `tests/interfaz-tabla-verdad.test.js` — 2 pruebas

- la tabla de verdad respeta el orden y pide confirmar la regeneración
- el menú de tipos del teléfono abre la tabla de verdad

## `tests/interfaz-tablas.test.js` — 1 pruebas

- crear una tabla, editar y pegar celdas, deshacer y referir el bloque

## `tests/interfaz-tarjetas.test.js` — 6 pruebas

- la tarjeta de una línea cabe en 140 px y presenta ocho acciones en posiciones fijas
- Ver todo expande una vista de más de tres líneas y pegar dentro respeta la bandeja
- una ecuación de una línea conserva sus límites de integral en la tarjeta compacta
- mover y deshacer conserva la edición por id y el foco en portátil
- mover y deshacer conserva la edición por id y el foco en móvil
- deshacer la creación cancela el borrador huérfano y enfoca Añadir bloque

## `tests/interfaz-tipo.test.js` — 3 pruebas

- el chip de tipo conserva el borrador y sincroniza ayudas, título y vista previa
- Más tipos usa activación de teclado y ofrece el selector si no hay showPicker
- el escritorio mantiene el selector y el título y el teléfono ahorra al menos 140 píxeles

## `tests/interfaz-toque-movil.test.js` — 1 pruebas

- el centro de Añadir medido mientras se escribe conserva el destino tras perder el foco

## `tests/interfaz-versiones.test.js` — 3 pruebas

- guardar, comparar y restaurar una versión conserva el respaldo
- un proyecto exportado se importa en un navegador con almacenamiento vacío
- recuperar tras recargar devuelve los bloques y el texto a medio escribir

## `tests/interfaz.test.js` — 7 pruebas

- la página abre sin errores en escritorio y en el teléfono
- la página abre sin errores aunque el navegador bloquee el almacenamiento del sitio
- añadir un bloque y generar deja su contenido literal en el código LaTeX
- el dedo desplaza las sugerencias de la barra invertida sin elegir ninguna
- Anterior y Siguiente recorren las sugerencias y tocar una la inserta
- la lista de sugerencias queda por encima de la barra del pulgar
- el botón Menú de la barra abre el menú del contexto y Escape devuelve el foco

## `tests/invariantes.test.js` — 4 pruebas

- INVARIANTES.md declara invariantes con identificadores únicos
- cada invariante nombra al menos un guardián
- cada guardián existe y sigue afirmando lo que se le atribuye
- INV-006: ni el sitio ni el proyecto cargan nada remoto

## `tests/list-outline.test.js` — 10 pruebas

- la sangría acepta espacios y tabuladores, recorta saltos e ignora líneas vacías y CRLF
- los marcadores fijan el tipo de un subnivel al abrirlo y se consumen en todos los niveles
- las posiciones opcionales apuntan al texto en listas planas y anidadas, incluso al recortar niveles
- la salida de una lista mixta sangra solo los subniveles y preserva el contenido literal
- hay como máximo cuatro listas del mismo tipo y se conservan los elementos recortados en orden
- el límite total cuenta las listas mixtas y los entornos que ya rodean al bloque
- sangrar conserva una selección invertida con Unicode y excluye la línea tras su extremo
- quitar sangría ajusta cursores dentro del prefijo, respeta líneas planas y retira espacios o tabulador
- Intro conserva el prefijo, aumenta marcadores numerados y reemplaza una selección invertida con Unicode
- Intro quita un nivel en elementos vacíos y deja un salto normal en la raíz

## `tests/macros.test.js` — 8 pruebas

- el borrador vigente conserva macros desde v3, migra v1/v2 sin macros y rechaza versiones futuras
- el preámbulo añade newcommand literal tras graphicx y no cambia sin macros
- la validación de macros protege nombres reservados del catálogo y entornos
- la definición de macro valida llaves, escapes, una línea y parámetros declarados
- la vista previa consume todos los argumentos y aísla gdef entre llamadas
- cada comando de katex-only es aceptado por el KaTeX incluido y se señala como error
- las macros del documento suprimen katex-only y empty/th conservan avisos de significado
- las macros aparecen antes del catálogo y se validan al importar configuración

## `tests/math-preview.test.js` — 8 pruebas

- extrae cada delimitador y conserva posiciones y prosa literal
- prioriza dobles dólares e ignora dólares escapados o sin pareja
- normaliza CRLF y acepta varios tramos y contenido vacío
- un dólar sin pareja conserva la fórmula destacada siguiente
- las dobles barras conservan como prosa los delimitadores aparentes
- los tipos matemáticos usan todo el contenido y derivan displayMode de la tabla
- todos los kinds no matemáticos extraen tramos delimitados
- analyzeContent clasifica resultados y fallos del renderizador inyectado

## `tests/menu-config.test.js` — 4 pruebas

- la resolución mantiene las ocho posiciones e incorpora los sectores predeterminados
- cada error identifica su campo y los ciclos incluyen enlaces de submenú
- un anillo independiente conserva enlaces, huecos y submenús en el archivo portátil
- un enlace a las acciones de tarjeta conserva el sector de mover deshabilitado en el editor

## `tests/outline.test.js` — 21 pruebas

- el tema numera los encabezados hermanos como subsecciones
- las ramas se numeran en profundidad y reinician los contadores inferiores
- sin tema los textos de la raíz son secciones
- el texto sin título deja pasar a sus hijos en el mismo nivel
- los niveles profundos llegan hasta subparagraph y por defecto pierden el número
- el esquema y el generador omiten el texto cuyo único contenido es el título
- un encabezado dentro de una definición conserva su nivel y se marca fuera de lugar
- cada entorno de teorema lleva un contador continuo e independiente
- cinco niveles numerados incluyen paragraph y subparagraph
- la profundidad del documento numera del primer al último nivel elegido
- cada contador de teorema se reinicia solo al comenzar una sección
- las insignias del tema y sus textos muestran la numeración del PDF
- los encabezados sin número conservan la insignia de su nivel y muestran solo el título
- las etiquetas de teorema incluyen su contador y el título opcional
- los bloques sin encabezado muestran el tipo y su título si existe
- la etiqueta de un encabezado fuera de lugar avisa qué entorno lo contiene
- el resumen sigue los ids al anidar y cuenta los demás bloques renumerados
- el resumen usa el plural cuando varios otros bloques cambian de número
- el resumen indica cuándo un encabezado queda como párrafo sin número
- el resumen detecta cambios de nivel entre dos encabezados sin número y usa la clave si no hay id
- el resumen informa cuando un movimiento no cambia la numeración

## `tests/overleaf.test.js` — 7 pruebas

- usa pdfLaTeX sin aviso hasta que existan perfiles de motor
- un borrador v8 migra sin vínculo de Overleaf
- solo acepta URLs exactas de proyectos y normaliza el archivo sin duplicar la extensión
- solo un clic en línea envía el código generado y el formulario siempre se retira
- el archivo LaTeX del paquete es byte a byte igual al documento generado
- cada envío crea una versión y el recibo local vive fuera del estado del documento
- Overleaf recibe los bytes del gráfico y un modelo 2D editable en notas.json

## `tests/packages.test.js` — 7 pruebas

- el plan solo emite paquetes activos válidos y conserva el orden canónico
- las opciones admiten claves y llaves equilibradas y rechazan caracteres de control
- v8 conserva el estado y los v1 a v7 sin paquetes mantienen la misma salida
- el catálogo reproducible indexa nombres de estilo y respeta el presupuesto
- el archivo propio permanece al desactivar y el modo seguro lo excluye
- los avisos respetan comentarios y detectan referencias múltiples y rangos
- el registro local reconoce diagnósticos y el mapa conserva la salida original

## `tests/pdflatex.test.js` — 13 pruebas

- pdflatex compila los fragmentos radiales y el enlace en un documento
- pdflatex confirma los números de cada destino tras dos compilaciones
- pdflatex confirma las ocho citas del curso y el orden de bibcite en IEEE
- pdflatex confirma las ocho citas del curso y el orden de bibcite en APA
- el PDF imprime los números de los encabezados en el orden del esquema
- el PDF coincide con el esquema a cinco niveles y reinicia los teoremas por sección
- pdflatex compila referencias múltiples y rangos en español con hyperref
- pdflatex incluye un estilo incrustado y compila su comando
- pdflatex compila tablas booktabs y de rejilla y cleveref imprime tabla 1
- pdflatex compila una tabla de verdad de tres variables
- pdfLaTeX compila TikZ literal en raíz y anidado con dos etiquetas de figura
- pdfLaTeX compila funciones, área, tangente, vectores y polígono con PGFPlots
- pdfLaTeX compila círculos exactos, una superficie con cortes, malla y una curva 3D

## `tests/project-merge.test.js` — 4 pruebas

- una fusión combina el movimiento con el texto y espera la resolución de la ecuación
- borrar un bloque editado exige decidir la estructura y no pierde sus cambios si se conserva
- dos órdenes incompatibles no se resolvieron mediante el último guardado
- la fusión se bloquea si introduce etiquetas duplicadas o entradas de otros documentos

## `tests/radial.test.js` — 6 pruebas

- los sectores empiezan arriba, giran a la derecha y asignan el borde al siguiente
- espera, cancelación, zona muerta, vibración y submenús en los dos modos
- el catálogo radial deriva referencias válidas y conserva objetivos de 44 píxeles
- los fragmentos radiales envuelven la selección literal y comparten los huecos
- todos los fragmentos radiales pasan KaTeX en su contexto y la comprobación previa
- el clic táctil posterior a soltar la barra se reconoce aun con detail cero y el teclado conserva el foco

## `tests/reference-picker.test.js` — 3 pruebas

- el selector encuentra destinos emitidos por número, palabras, título o etiqueta sin acentos
- la selección crea etiquetas únicas y comparte las reglas de referencia y de rango
- el selector combina claves bibliográficas en ambos formatos y aparece en /ref

## `tests/referenced-files.test.js` — 4 pruebas

- enumera imágenes de la raíz, un teorema y una lista en orden del árbol
- detecta archivos en el contenido literal y omite los comentarios de LaTeX
- conserva la primera referencia por ruta y devuelve la misma lista en cada llamada
- las rutas de bloques de imagen coinciden con las que emite el generador

## `tests/references.test.js` — 8 pruebas

- cada error bibliográfico identifica su campo y la clave se propone sin colisiones
- las fichas IEEE y APA formatean autores, edición, lugar y campos literales o escapados
- IEEE sigue las citas de padres e hijos y APA ordena por apellido, año y título
- natbib solo se activa por una ficha o por un comando propio escrito fuera de comentarios
- las sugerencias de cita sustituyen solo la clave actual con opcionales, estrella y varias claves
- la migración de v5, la configuración antigua y el proyecto conservan la bibliografía
- la conversión conserva las claves y las líneas literales y rechaza colisiones de forma atómica
- el resumen bibliográfico distingue claves rotas, conflictos antiguos y fichas APA o sin cita

## `tests/selection-scope.test.js` — 6 pruebas

- fracciones anidadas, relaciones y delimitadores amplían rangos estrictamente crecientes
- la raíz con índice y los subíndices y superíndices compuestos incluyen su base
- left y right forman un grupo y las llaves escapadas y comentarios son atómicos
- los entornos de matriz distinguen celda, fila y fórmula con delimitadores
- la prosa española y text dentro de matemáticas usan palabras y oraciones
- reducir recupera exactamente una selección hacia atrás y respeta extremos y grafemas

## `tests/shortcuts.test.js` — 10 pruebas

- los atajos tienen identificadores y combinaciones por ámbito únicos
- los atajos respetan AltGr, las teclas de los widgets y las combinaciones del navegador
- los atajos usan el código físico y muestran teclas legibles y accesibles
- los atajos internos del tablero se limitan a la búsqueda y la rejilla
- Ctrl+Intro incorpora bloques y en macOS usa Meta sin confundir AltGr
- Menú y Mayús+F10 se reservan al campo Contenido
- la plataforma moderna tiene prioridad sobre la clásica
- una tecla sin modificar excluye los cuatro modificadores
- el singular se reserva para una unidad
- los atajos de documento no se solapan con ningún ámbito y tienen acción y botón

## `tests/suggestion-sources.test.js` — 2 pruebas

- la prioridad y la aceptación son de la misma fuente
- barra diagonal, referencias, citas, comandos y entornos reconocen sus tokens

## `tests/symbols.test.js` — 21 pruebas

- inserta al principio, en medio y al final del contenido
- sustituye la selección activa y conserva el resto
- acepta una selección invertida sin perder contenido
- trabaja sobre un campo vacío
- conserva caracteres Unicode fuera del ASCII y cuenta en unidades UTF-16
- un índice ausente o fuera de rango se ajusta al contenido
- insertar la cadena vacía no altera el contenido
- el catálogo es coherente: identificadores únicos y grupos declarados
- el conjunto inicial cubre griegas, conectores, cuantificadores, relaciones y agrupación
- el nombre accesible describe el comando en palabras
- la búsqueda ignora acentos, mayúsculas y acepta el comando
- una búsqueda vacía devuelve todo el catálogo y una sin coincidencias devuelve nada
- cubre el alfabeto griego y sus variantes válidas
- cubre conjuntos y topología sin comandos de paquetes ajenos
- las plantillas abren un hueco o envuelven una selección
- todo el catálogo se puede representar con KaTeX
- las flechas horizontales de la rejilla dan la vuelta e Inicio y Fin van a los extremos
- la rejilla vuelve al buscador arriba y ajusta la última fila incompleta
- la navegación admite una sola columna y una rejilla vacía
- el cambio circular de categoría incluye Recientes al principio
- los recientes conservan hasta doce símbolos distintos y conocidos en orden de inserción

## `tests/table-model.test.js` — 5 pruebas

- las operaciones de tabla son puras y mantienen una matriz rectangular
- pegar una matriz desde una celda amplía la tabla y limita el tamaño
- el borrador v9 migra a v10 y la tabla se sanea y se conserva en el historial
- las tablas generan los tres estilos, conservan la celda literal y numeran pies y etiquetas
- la comprobación previa sitúa los separadores literales y saltos de fila en sus celdas

## `tests/templates.test.js` — 6 pruebas

- las once plantillas incluidas son válidas, renderizan sus fórmulas y no producen errores previos
- las plantillas rechazan saltos de profundidad, padres incompatibles, tipos y comandos duplicados
- el menú / deriva tipos de la tabla, tolera acentos y separa el título
- la cola usa las rutas insertadas y el teorema y su demostración son hermanos
- omitir un padre omite su descendencia y capturar una rama conserva opciones de imagen
- una plantilla conserva el formato de una lista antigua hasta que se modifica el contenido

## `tests/text-diff.test.js` — 3 pruebas

- Myers conserva líneas repetidas y produce un camino mínimo con extremos vacíos y CRLF
- las diferencias agrupan cambios cercanos y conservan tres líneas de contexto
- el informe ubica por id los bloques movidos y distingue los borrados y el preámbulo

## `tests/text-insertion.test.js` — 2 pruebas

- diffEdit calcula inserciones, borrados y reemplazos mínimos sin cambios ficticios
- diffEdit nunca divide un par sustituto UTF-16 en sus límites

## `tests/thumb-bar.test.js` — 2 pruebas

- la lista abierta tiene prioridad sobre el alcance y el cursor
- el arrastre cuenta pasos completos con signo cada 28 píxeles

## `tests/truth-table.test.js` — 4 pruebas

- las fórmulas respetan precedencia, implicación por la derecha y equivalencias conocidas
- el analizador reconoce las grafías de los conectivos y localiza los errores
- la tabla de p y q enumera primero todo verdadero y conserva la fuente en el borrador
- las subfórmulas siguen la evaluación y la tabla respeta el orden y los límites

## `tests/version-storage.test.js` — 8 pruebas

- al recuperar en IndexedDB se unen los identificadores y prevalece la versión que ya estaba allí
- la recuperación en IndexedDB conserva las 30 automáticas más recientes por documento y las manuales
- sin IndexedDB se guardan en localStorage las 8 automáticas más recientes y las manuales
- la cuota llena rechaza la actualización de localStorage y deja legible la versión anterior
- si localStorage lanza al acceder, la alternativa rechaza tanto la lectura como la actualización
- si la copia alternativa es ilegible, IndexedDB sigue disponible y conserva la copia con un aviso
- si falla la apertura de IndexedDB, la alternativa puede releer las versiones guardadas
- recuperar mantiene la copia local si otra escritura la cambia durante la fusión

## `tests/versions.test.js` — 9 pruebas

- el historial limita cien pasos, restaura en ambas direcciones y descarta la rama rehecha
- las diferencias por id abarcan posición, padre, opciones, lista, macros y líneas
- la retención conserva las manuales y cuenta las automáticas por documento
- las exportaciones se deduplican por contenido y la migración del borrador es idempotente
- el proyecto valida, informa qué versiones omite y combina por id sin sobrescribir
- el autoguardado distingue cambios pendientes, guardado correcto y error sin perder la copia previa
- las opciones de numeración se conservan en versiones, historial y proyectos
- leer una sesión antigua normaliza el borrador y conserva el editor y la fecha
- leer una sesión ausente, ilegible o bloqueada devuelve null sin restaurar el respaldo previo

## `tests/zip-reader.test.js` — 4 pruebas

- el ZIP lee contenido almacenado y deflate con rutas UTF-8 e ignora carpetas
- el ZIP rechaza cifrado, ZIP64, exceso de tamaño o entradas y datos corruptos
- al traer archivos, se prioriza el nombre del recibo, después main.tex y luego documentclass
- traer de Overleaf identifica las copias y detecta las ediciones LaTeX por separado

## `tests/check-site.mjs` — comprobación estructural

No usa `node:test`: es un script con 54 aserciones sobre `index.html` (doctype, un solo `main` y `h1`, enlace de salto, orden de los scripts clásicos, rutas relativas, etiquetas asociadas y ayudas visibles). Se ejecuta con `npm test`.

---

487 pruebas con `node:test` más la comprobación estructural.
