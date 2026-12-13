/** Parte un texto en líneas que caben en un ancho, según una función de medida (canvas u otra). */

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
