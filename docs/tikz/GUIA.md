# Gráficos TikZ: del primer dibujo a tu propia plantilla

## 1. Haz una figura desde el editor

1. En **Escribir**, elige **Gráfico TikZ** o escribe `/tikz` en un bloque vacío.
2. En **Modo de gráfico**, selecciona **Plantilla** y elige el tipo de figura.
   Cambia los datos de **Contenido** y pulsa **Ver gráfico**. La vista es local
   y orientativa; el PDF es el resultado final.
3. Añade un título si quieres un pie y una etiqueta como `fig:espiral` si quieres
   referirla con `\ref{fig:espiral}`. Guarda el bloque.
4. En las opciones de exportación, abre **Gestionar paquetes** y activa
   **tikz** y **pgfplots** para las plantillas. Descarga el `.tex` o llévalo a
   Overleaf y compílalo con pdfLaTeX. La exportación en modo seguro no incluye
   estos paquetes y se bloquea si hay un gráfico.

| Plantilla | Prueba en **Contenido** | Qué puedes ajustar |
|---|---|---|
| **Círculos** | `0,0;1` y, en otra línea, `1,.5;.3` | Centro y radio por línea, relleno y ventana. Las unidades de x e y son iguales. |
| **Superficie 3D** | `(x^2-y^2)/3` o `sin(x)*cos(y)` | Límites x/y/z, azimut, elevación, 9/17/25 muestras por lado, malla o superficie y paleta. |
| **Curva paramétrica 3D** | Tres líneas: `cos(t)`, `sin(t)`, `t/2` | Intervalo de t, cámara y ventana x/y/z. Con t entre 0 y 4π obtienes una hélice de dos vueltas. |

Usa punto decimal y escribe la multiplicación con `*`. Las funciones
trigonométricas usan radianes; el azimut y la elevación usan grados. La malla
elimina celdas que cruzan cortes detectados o salen del intervalo de z:
si faltan caras, amplía la ventana o prueba una resolución mayor. El muestreo
no demuestra continuidad.

**Plano tangente:** en una superficie, abre **Límites y parámetros del
gráfico** y marca **Mostrar plano tangente**. Da el punto y las dos parciales.
Para `f(x,y)=(x^2-y^2)/3` en `(1,0)`, escribe `2/3` como decimal
`0.666667` en la parcial de x y `0` en la de y. El editor calcula la altura
en el punto; no calcula ni verifica las derivadas.

## 2. Personaliza o retoca el TikZ

Primero ajusta la ventana, la vista y la disposición desde el formulario.
Para cambiar trazos, anotaciones o estilos no disponibles, abre **Código
TikZ generado**. Puedes **Copiar TikZ**, o **Convertir a TikZ libre** para
editarlo aquí. Confirma la conversión. Puedes deshacerla desde el historial
de estructura; pegar el TeX no reconstruye la plantilla.

Para empezar en modo libre, pega solo el entorno, no el preámbulo. Este
ejemplo necesita **tikz** (no **pgfplots**):

```tex
\begin{tikzpicture}
  \draw[blue, thick, fill=blue!12] (0,0) circle[radius=1];
  \fill (0,0) circle[radius=1.2pt];
  \draw[->, dashed] (0,0) -- (1,0) node[midway,below] {$r$};
\end{tikzpicture}
```

Prueba cambiar `blue` por `teal`, `thick` por `very thick` o el texto de
la etiqueta. Si usas una biblioteca admitida, p. ej. `arrows.meta`, declárala
en **Disposición y bibliotecas TikZ** en lugar de pegar `\usetikzlibrary` en
el bloque. Puedes reutilizar una figura con la acción **Guardar como plantilla**
de la tarjeta. El navegador no ejecuta el modo libre.

## 3. Añade una plantilla al proyecto

El registro está en [geometry.js](../../assets/js/graphics/geometry.js).
Como primer ejercicio, añade una entrada dentro de `presets`:

```js
horizontal: {
  label: "Recta horizontal",
  input: "2",
  hint: "Escribe la altura de la recta.",
},
```

El selector se construye a partir del registro. Esta entrada usa el camino
de una función de x constante y no requiere otro renderizador. Para un tipo
nuevo, añade la normalización y validación, y devuelve geometría numérica
para [SVG](../../assets/js/graphics/svg.js) y LaTeX. Para 3D, el muestreo, la
cámara y la salida están en [spatial.js](../../assets/js/graphics/spatial.js).
Guarda parámetros, no código derivado. No evalúes expresiones como JavaScript
ni construyas SVG con HTML de usuario.

Añade una prueba de valores, otra del editor y un caso de pdfLaTeX.
Ejecuta `npm run inventario`, `npm test` y `npm run check:js`.
Consulta los manuales oficiales de [TikZ](https://tikz.dev/) y
[PGFPlots 3D](https://tikz.dev/pgfplots/reference-3dplots).
