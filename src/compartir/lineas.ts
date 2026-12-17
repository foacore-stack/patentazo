/** Parte un texto en líneas que caben en un ancho, según una función de medida (canvas u otra). */

export interface CajaTexto {
  ancho: number;
  alto: number;
  /** Tamaños de letra a probar, de mayor a menor. */
  tamanos: readonly number[];
  /** Alto de línea relativo al tamaño de letra. */
  interlineado: number;
}

export interface TextoAjustado {
  tamano: number;
  lineas: string[];
}

/** Busca la letra más grande con que el texto cabe en la caja sin partir palabras; si ninguna sirve, la más chica. */
export function ajustarTexto(texto: string, medir: (s: string, tamano: number) => number, caja: CajaTexto): TextoAjustado {
  const palabras = texto.split(/\s+/);
  const masLarga = (t: number) => Math.max(...palabras.map((p) => medir(p, t)));
  const partir = (t: number, ancho: number) => partirEnLineas(texto, (s) => medir(s, t), ancho);

  const chico = caja.tamanos[caja.tamanos.length - 1] ?? 16;
  const tamano =
    caja.tamanos.find((t) => masLarga(t) <= caja.ancho && partir(t, caja.ancho).length * t * caja.interlineado <= caja.alto) ?? chico;

  // Mismo número de líneas en el menor ancho posible: quedan parejas.
  let lineas = partir(tamano, caja.ancho);
  const minimo = masLarga(tamano);
  for (let ancho = caja.ancho * 0.97; ancho >= minimo; ancho -= caja.ancho * 0.03) {
    const parejas = partir(tamano, ancho);
    if (parejas.length > lineas.length) break;
    lineas = parejas;
  }
  return { tamano, lineas };
}

export function partirEnLineas(texto: string, medir: (s: string) => number, anchoMaximo: number): string[] {
  const palabras = texto.split(/\s+/).filter((p) => p !== '');
  const lineas: string[] = [];
  let actual = '';

  for (const palabra of palabras) {
    if (medir(palabra) > anchoMaximo) {
      // Palabra más larga que la línea: se corta por caracteres.
      if (actual) lineas.push(actual);
      let trozo = '';
      for (const c of palabra) {
        if (trozo && medir(trozo + c) > anchoMaximo) {
          lineas.push(trozo);
          trozo = c;
        } else {
          trozo += c;
        }
      }
      actual = trozo;
      continue;
    }
    const candidata = actual ? `${actual} ${palabra}` : palabra;
    if (medir(candidata) <= anchoMaximo) {
      actual = candidata;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}
