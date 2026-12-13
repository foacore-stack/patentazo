/**
 * Validador de frases.
 *
 * Regla: la frase es válida si, quitando como máximo una palabra por comodín (que cumpla la letra
 * de ese comodín), las palabras restantes cumplen las letras de la patente en orden.
 *
 * Algoritmo (programación dinámica sobre estados (i, j, máscara)):
 *   i = palabras consumidas, j = letras de la patente cubiertas, máscara = comodines ya usados.
 *   Cada palabra i puede cubrir la letra j, o ser un comodín c no usado.
 *   1. Hacia adelante: qué estados son alcanzables desde (0, 0, 0).
 *   2. Se elige el objetivo: (n, m, *) si la frase es válida; si no, el prefijo alineable más largo
 *      y, dentro de él, el mayor número de letras cubiertas.
 *   3. Hacia atrás: desde qué estados se puede llegar a ese objetivo.
 *   4. Recorrido hacia adelante prefiriendo "letra" antes que "comodín" (y el comodín de menor índice),
 *      pero solo por estados que llegan al objetivo. Así se marca el máximo de palabras como letra sin
 *      perder una solución que exista, y el resultado es siempre el mismo para la misma frase.
 */

import { normalizarTexto, separarPalabras, type Palabra } from './normalizar';
import type { Equivalencias, Modo } from './tipos';

export type Rol =
  | { tipo: 'letra'; indice: number }
  | { tipo: 'comodin'; indice: number }
  | { tipo: 'no-cumple' }
  | { tipo: 'ignorada' };

export interface PalabraEvaluada extends Palabra {
  rol: Rol;
}

export type Problema = 'vacia' | 'faltan-letras' | 'palabra-no-cumple';

export interface ReglasValidacion {
  letras: readonly string[];
  comodines: readonly string[];
  modo: Modo;
  equivalencias: Equivalencias;
}

export interface ResultadoValidacion {
  valida: boolean;
  palabras: PalabraEvaluada[];
  letrasCubiertas: number;
  /** Próxima letra de la patente por cubrir, o null si están todas. */
  siguienteLetra: string | null;
  problema: Problema | null;
}

/** Normaliza un mapa de equivalencias escrito a mano: claves en mayúscula, prefijos sin tildes, sin vacíos ni duplicados. */
export function prepararEquivalencias(crudo: Readonly<Record<string, readonly string[]>>): Equivalencias {
  const resultado: Record<string, string[]> = {};
  for (const [clave, prefijos] of Object.entries(crudo)) {
    if (clave.startsWith('_')) continue;
    const letra = clave.trim().toUpperCase();
    const lista = resultado[letra] ?? [];
    for (const p of prefijos) {
      const limpio = normalizarTexto(p.trim());
      if (limpio !== '' && !lista.includes(limpio)) lista.push(limpio);
    }
    resultado[letra] = lista;
  }
  return resultado;
}

/** ¿La palabra (ya normalizada) cumple la letra en el modo dado? */
export function cumpleLetra(clave: string, letra: string, modo: Modo, equivalencias: Equivalencias): boolean {
  if (modo === 'libre') return true;
  if (clave === '') return false;
  const mayuscula = letra.toUpperCase();
  if (clave.startsWith(normalizarTexto(mayuscula))) return true;
  if (modo === 'estricto') return false;
  return (equivalencias[mayuscula] ?? []).some((prefijo) => clave.startsWith(prefijo));
}

export function validarFrase(texto: string, reglas: ReglasValidacion): ResultadoValidacion {
  const { letras, comodines, modo, equivalencias } = reglas;
  const todas = separarPalabras(texto);
  const claves = todas.filter((p) => p.cuenta).map((p) => p.clave);
  const n = claves.length;
  const m = letras.length;
  const k = comodines.length;

  if (n === 0) {
    return {
      valida: false,
      palabras: todas.map((p) => ({ ...p, rol: { tipo: 'ignorada' } })),
      letrasCubiertas: 0,
      siguienteLetra: letras[0] ?? null,
      problema: 'vacia',
    };
  }

  const cumpleL = claves.map((c) => letras.map((l) => cumpleLetra(c, l, modo, equivalencias)));
  const cumpleC = claves.map((c) => comodines.map((l) => cumpleLetra(c, l, modo, equivalencias)));

  const mascaras = 1 << k;
  const pos = (i: number, j: number, mascara: number) => (i * (m + 1) + j) * mascaras + mascara;
  const total = (n + 1) * (m + 1) * mascaras;

  // 1. Alcanzables desde el inicio.
  const alcanzable = new Uint8Array(total);
  alcanzable[pos(0, 0, 0)] = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= m; j++) {
      for (let mascara = 0; mascara < mascaras; mascara++) {
        if (!alcanzable[pos(i, j, mascara)]) continue;
        if (j < m && cumpleL[i]![j]) alcanzable[pos(i + 1, j + 1, mascara)] = 1;
        for (let c = 0; c < k; c++) {
          const bit = 1 << c;
          if (!(mascara & bit) && cumpleC[i]![c]) alcanzable[pos(i + 1, j, mascara | bit)] = 1;
        }
      }
    }
  }

  // 2. Objetivo: el prefijo alineable más largo y, en él, el máximo de letras cubiertas.
  const hayEstado = (i: number, j: number) => {
    for (let mascara = 0; mascara < mascaras; mascara++) if (alcanzable[pos(i, j, mascara)]) return true;
    return false;
  };
  let largo = 0;
  let cubiertas = 0;
  buscar: for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (hayEstado(i, j)) {
        largo = i;
        cubiertas = j;
        break buscar;
      }
    }
  }

  // 3. Desde qué estados se llega al objetivo.
  const llega = new Uint8Array(total);
  for (let mascara = 0; mascara < mascaras; mascara++) llega[pos(largo, cubiertas, mascara)] = 1;
  for (let i = largo - 1; i >= 0; i--) {
    for (let j = 0; j <= m; j++) {
      for (let mascara = 0; mascara < mascaras; mascara++) {
        let ok = j < m && cumpleL[i]![j] === true && llega[pos(i + 1, j + 1, mascara)] === 1;
        for (let c = 0; c < k && !ok; c++) {
          const bit = 1 << c;
          ok = !(mascara & bit) && cumpleC[i]![c] === true && llega[pos(i + 1, j, mascara | bit)] === 1;
        }
        if (ok) llega[pos(i, j, mascara)] = 1;
      }
    }
  }

  // 4. Recorrido preferente: letra antes que comodín.
  const roles: Rol[] = [];
  let j = 0;
  let mascara = 0;
  for (let i = 0; i < largo; i++) {
    if (j < m && cumpleL[i]![j] && llega[pos(i + 1, j + 1, mascara)]) {
      roles.push({ tipo: 'letra', indice: j });
      j++;
      continue;
    }
    for (let c = 0; c < k; c++) {
      const bit = 1 << c;
      if (!(mascara & bit) && cumpleC[i]![c] && llega[pos(i + 1, j, mascara | bit)]) {
        roles.push({ tipo: 'comodin', indice: c });
        mascara |= bit;
        break;
      }
    }
  }
  for (let i = largo; i < n; i++) roles.push({ tipo: 'no-cumple' });

  let r = 0;
  const palabras: PalabraEvaluada[] = todas.map((p) => ({
    ...p,
    rol: p.cuenta ? (roles[r++] as Rol) : { tipo: 'ignorada' },
  }));

  const completa = largo === n && cubiertas === m;
  const valida = modo === 'libre' || completa;
  let problema: Problema | null = null;
  if (!valida) problema = largo < n ? 'palabra-no-cumple' : 'faltan-letras';

  return {
    valida,
    palabras,
    letrasCubiertas: cubiertas,
    siguienteLetra: letras[cubiertas] ?? null,
    problema,
  };
}
