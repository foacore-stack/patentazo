# Patentazo

Juego diario en español de Chile. Cada día hay una patente y una consigna: escribe una frase en la que
cada palabra empiece con una letra de la patente, en orden. Los números dan una letra comodín opcional.
Se gana al completar las letras. Los puntos miden esfuerzo, no gracia, y no hay ranking: la gracia es
compartir la frase con tu grupo.

- Sitio estático, sin servidor. Lo que escribe el jugador se guarda solo en su navegador (`localStorage`)
  y la política de seguridad del sitio publicado impide que la página haga peticiones de red.
- Las patentes son ficticias y la placa es un diseño propio, sin logos ni diseños oficiales.

## Desarrollo

Requiere Node 18.15 o superior (el despliegue usa Node 20).

```sh
npm install
npm run dev         # servidor local en http://localhost:5173
npm test            # pruebas
npm run coverage    # pruebas con cobertura
npm run verificar   # revisa 365 días de patentes y el banco de consignas
npm run build       # sitio listo en dist/
npm run preview     # sirve dist/ para probar la versión publicada
npm run imagenes    # regenera public/vista-previa.png e icono-apple.png desde recursos/ (Chrome o Edge)
```

En desarrollo, `?patente=KDCX32` muestra una patente de prueba sin tocar lo guardado.

`npm run verificar -- --desde 2027-01-01 --dias 30 --mostrar` lista días concretos.

## Editar el contenido

Todo lo de Chile está en `src/paises/cl/`:

| Archivo | Qué contiene |
|---|---|
| `consignas.json` | Banco de consignas. Agrega objetos `{ id, tipo, texto, activa }` con un `id` nuevo; para retirar una, pon `"activa": false` en vez de borrarla. |
| `equivalencias.json` | Letras que el modo flexible acepta como iguales (K = C, X = CH…). |
| `bloqueo.json` | Combinaciones de letras que nunca se usan en una patente. |
| `pais.json` | Alfabeto, formatos de patente, calendario por día de la semana y la semilla (`sal`). |

Después de editar, corre `npm run verificar`: avisa de ids o textos repetidos y si el banco tiene
menos de 365 consignas (con menos, se repiten antes de un año).

Cambiar la `sal` o `fechaInicio` cambia todas las patentes futuras y pasadas. Quien ya abrió el día
conserva su puzzle, porque se guarda al abrirlo.

`pais.json` también trae el `ejemplo` de «Cómo jugar» (patente, consigna y frase) y
`ayudaEquivalencias`, el texto corto de muestra para la validación flexible. Al cargar el paquete se
comprueba que el ejemplo sea una jugada correcta; si no, el sitio no compila.

## Otro país

1. Copia `src/paises/cl/` a `src/paises/<id>/` y cambia los cuatro JSON (el `id` de `pais.json` debe
   ser `<id>`, dos o tres letras minúsculas).
2. Agrégalo al registro en `src/paises/index.ts`.
3. Compila con `VITE_PAIS=<id> npm run build` (sin la variable se usa Chile).

Cada país guarda sus datos aparte en el navegador. `tests/paises.test.ts` usa un país inventado
para comprobar que un paquete nuevo funciona sin tocar el código.

## Compartir

El texto que se copia lleva la patente, la consigna, la frase, los puntos y el link simple del juego.
La imagen (1080×1080) se dibuja en el navegador, con la misma tipografía y el mismo auto del juego.

Antes el link llevaba la frase en el fragmento (`#f=…`). Esos enlaces siguen abriendo: muestran la
placa, la consigna y la frase, y un botón para jugar la de hoy. El navegador nunca envía el fragmento
al servidor y nada de eso se guarda.

## Publicar

`npm run build` deja el sitio en `dist/`, con rutas relativas, así que funciona en cualquier carpeta.

- **GitHub Pages:** sube el repositorio a GitHub y en *Settings → Pages* elige *GitHub Actions*.
  `.github/workflows/desplegar.yml` prueba, construye y publica en cada push a `main`.
- **Cloudflare Pages o Netlify:** comando `npm run build`, carpeta `dist`, variables `NODE_VERSION=20`
  y `VITE_URL_SITIO=https://tu-sitio/` (para la imagen de vista previa en los chats).
  Ambos leen `public/_headers`, que agrega cabeceras de seguridad.

En GitHub Pages, `VITE_URL_SITIO` se toma sola de la configuración de Pages.

## Estructura

```
src/core/            lógica pura: patente, comodín, validación, puntaje, consignas, fechas, azar con semilla
src/paises/cl/       paquete de país (datos editables)
src/almacenamiento/  estado guardado en el navegador
src/compartir/       texto, imagen (canvas) y portapapeles
src/ui/              pantalla: escena, placa, modo teclado (teclado.ts) y modelo de vista
src/arte/            dibujo SVG propio (el auto) y la tipografía Overpass (licencia en `public/licencia-overpass.txt`)
scripts/             verificación de 365 días y del banco; generador de imágenes
recursos/            fuentes HTML de las imágenes PNG de public/
tests/               pruebas (Vitest)
```

## Fuentes de los formatos

Los formatos de patente se basan en el DS 53/1984, el DS 135/2006 y el DS 114/2026 (BCN LeyChile).
Las letras que usa cada formato no aparecen en ninguna norma oficial que haya encontrado; las del
formato actual vienen de fuentes secundarias y se pueden cambiar en `pais.json`.
