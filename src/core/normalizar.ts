/** Normalización de texto y separación en palabras. */

export interface Palabra {
  /** Texto tal como lo escribió el jugador. */
  original: string;
  /** Minúsculas, sin tildes (ñ → n), sin apóstrofos ni guiones. */
  clave: string;
  /** Posición en el texto original: texto.slice(inicio, fin) === original. */
  inicio: number;
  fin: number;
  /** false para números y grupos que no empiezan con letra: se muestran, pero no se validan. */
  cuenta: boolean;
}

export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Letras, números, marcas combinantes, apóstrofos y guiones forman una palabra; todo lo demás separa. */
const PALABRA = /[\p{L}\p{N}\p{M}'’\-]+/gu;
const UNIONES = /['’\-]/g;

export function separarPalabras(texto: string): Palabra[] {
  const palabras: Palabra[] = [];
  for (const m of texto.matchAll(PALABRA)) {
    const original = m[0];
    const clave = normalizarTexto(original).replace(UNIONES, '');
    if (clave === '') continue;
    const inicio = m.index ?? 0;
    palabras.push({ original, clave, inicio, fin: inicio + original.length, cuenta: /^\p{L}/u.test(clave) });
  }
  return palabras;
}
