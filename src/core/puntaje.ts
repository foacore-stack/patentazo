/**
 * Puntaje de una frase. Mide esfuerzo (largo y letras difíciles), no gracia.
 *
 * Ganar es aparte: se gana al completar las letras de la patente en orden, con o sin comodín.
 * Solo una frase ganadora tiene puntos, y en modo "libre" no hay puntaje porque no se valida nada.
 */

import { sigueLectura } from './lectura';
import type { ReglasValidacion, ResultadoValidacion } from './validador';

/** Desde este largo, más letras no dan más puntos: una palabra larguísima no decide sola. */
export const TOPE_POR_PALABRA = 8;
/** Una palabra más larga no puntúa (filtro contra trampas), aunque sirve para ganar. */
export const LARGO_MAXIMO = 14;

/**
 * Extra por empezar con esa misma letra. Es una estimación de cuántas palabras comunes del español
 * empiezan con cada letra (menos palabras = más puntos), no un conteo sobre un diccionario.
 */
export const EXTRA_POR_LETRA: Readonly<Record<string, number>> = {
  A: 0, C: 0, D: 0, E: 0, M: 0, P: 0, S: 0, T: 0,
  B: 1, F: 1, G: 1, H: 1, I: 1, L: 1, R: 1, V: 1,
  J: 2, N: 2, O: 2, U: 2,
  Q: 3, Y: 3, Z: 3,
  K: 4,
  W: 5, X: 5,
};

export type Escalon = 'sin-comodin' | 'comodin' | 'al-pie';

/** Bonus no acumulables: se gana solo el del escalón alcanzado. */
export const BONUS: Readonly<Record<Escalon, number>> = { 'sin-comodin': 5, comodin: 10, 'al-pie': 25 };

export interface Medalla {
  nombre: string;
  icono: string;
  /** Puntos desde los que se obtiene. */
  desde: number;
}

/** De menor a mayor. Umbrales fijados simulando frases cortas, medianas y largas sobre un año de patentes. */
export const MEDALLAS: readonly [Medalla, ...Medalla[]] = [
  { nombre: 'En marcha', icono: '🔑', desde: 0 },
  { nombre: 'En carretera', icono: '🛣️', desde: 25 },
  { nombre: 'Turbo', icono: '💨', desde: 40 },
  { nombre: 'Pole position', icono: '🏁', desde: 55 },
];

export interface Puntaje {
  gano: boolean;
  alPieDeLaLetra: boolean;
  /** null si no ganó. */
  escalon: Escalon | null;
  puntosPalabras: number;
  bonus: number;
  total: number;
  /** null si no ganó. */
  medalla: Medalla | null;
}

const puntua = (clave: string) =>
  clave.length > 1 && clave.length <= LARGO_MAXIMO && /[aeiou]/.test(clave) && !/(.)\1\1/u.test(clave);

/** Una consonante suelta no es palabra; "a", "e", "o", "u" e "y" sí lo son. */
const esPalabra = (clave: string) => clave.length > 1 || 'aeouy'.includes(clave);

/** Puntos de una palabra ya normalizada (minúsculas, sin tildes) que cubre la letra dada. */
export function puntosPalabra(clave: string, letra: string): number {
  if (!puntua(clave)) return 0;
  const extra = clave.startsWith(letra.toLowerCase()) ? (EXTRA_POR_LETRA[letra.toUpperCase()] ?? 0) : 0;
  return Math.min(clave.length, TOPE_POR_PALABRA) + extra;
}

export function medallaPara(puntos: number): Medalla {
  return MEDALLAS.reduce((mejor, m) => (puntos >= m.desde ? m : mejor), MEDALLAS[0]);
}

/** Puntaje a partir del resultado de validarFrase y las mismas reglas con que se validó. */
export function calcularPuntaje(
  resultado: ResultadoValidacion,
  { letras, comodines, modo }: Pick<ReglasValidacion, 'letras' | 'comodines' | 'modo'>,
): Puntaje {
  if (!resultado.valida || modo === 'libre') {
    return { gano: false, alPieDeLaLetra: false, escalon: null, puntosPalabras: 0, bonus: 0, total: 0, medalla: null };
  }

  const vistas = new Set<string>();
  let puntosPalabras = 0;
  let usaComodin = false;
  let comodinSuelto = false; // la letra se puso (basta tocar la ficha), pero no se escribió la palabra
  for (const { clave, rol } of resultado.palabras) {
    if (rol.tipo !== 'letra' && rol.tipo !== 'comodin') continue;
    if (rol.tipo === 'comodin') {
      if (esPalabra(clave)) usaComodin = true;
      else comodinSuelto = true;
    }
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    const letra = (rol.tipo === 'letra' ? letras : comodines)[rol.indice] ?? '';
    puntosPalabras += puntosPalabra(clave, letra);
  }

  const alPieDeLaLetra = !comodinSuelto && sigueLectura(resultado.palabras, letras, comodines);
  const escalon: Escalon = alPieDeLaLetra ? 'al-pie' : usaComodin ? 'comodin' : 'sin-comodin';
  const bonus = BONUS[escalon];
  const total = puntosPalabras + bonus;
  return { gano: true, alPieDeLaLetra, escalon, puntosPalabras, bonus, total, medalla: medallaPara(total) };
}
