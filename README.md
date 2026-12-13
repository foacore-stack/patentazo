# Patentazo

Juego diario en español de Chile. Cada día hay una patente y una consigna: escribe una frase en la que
cada palabra empiece con una letra de la patente, en orden. Los números dan una letra comodín opcional.
No hay puntaje ni ranking: la gracia es compartir la frase con tu grupo.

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

## Publicar

`npm run build` deja el sitio en `dist/`, con rutas relativas, así que funciona en cualquier carpeta.

- **GitHub Pages:** sube el repositorio a GitHub y en *Settings → Pages* elige *GitHub Actions*.
  `.github/workflows/desplegar.yml` prueba, construye y publica en cada push a `main`.
- **Cloudflare Pages o Netlify:** comando `npm run build`, carpeta `dist`, variable `NODE_VERSION=20`.
  Ambos leen `public/_headers`, que agrega cabeceras de seguridad.

## Estructura

```
src/core/            lógica pura: patente, comodín, validación, consignas, fechas, azar con semilla
src/paises/cl/       paquete de país (datos editables)
src/almacenamiento/  estado guardado en el navegador
src/compartir/       texto, imagen (canvas) y portapapeles
src/ui/              pantalla
scripts/             verificación de 365 días y del banco
tests/               pruebas (Vitest)
```

## Fuentes de los formatos

Los formatos de patente se basan en el DS 53/1984, el DS 135/2006 y el DS 114/2026 (BCN LeyChile).
Las letras que usa cada formato no aparecen en ninguna norma oficial que haya encontrado; las del
formato actual vienen de fuentes secundarias y se pueden cambiar en `pais.json`.
