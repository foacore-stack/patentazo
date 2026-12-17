/**
 * Lectura completa de la patente: sus letras seguidas de las letras de los comodines, en el orden
 * de la placa. PF·GG·70 → P F G G O★.
 */

import type { PalabraEvaluada } from './validador';

export interface LetraLectura {
  letra: string;
  esComodin: boolean;
}

export function lecturaCompleta(letras: readonly string[], comodines: readonly string[]): LetraLectura[] {
  return [...letras.map((letra) => ({ letra, esComodin: false })), ...comodines.map((letra) => ({ letra, esComodin: true }))];
}

/**
 * ¿Las palabras siguen la lectura completa, una por letra y sin nada de más?
 * Un número escrito ("18") tiene rol "ignorada", así que cuenta como palabra extra.
 *
 * Basta mirar los roles: el validador asigna letras antes que comodines, y comodines de izquierda
 * a derecha, así que una frase fiel siempre recibe justo los roles de la lectura.
 */
export function sigueLectura(palabras: readonly PalabraEvaluada[], letras: readonly string[], comodines: readonly string[]): boolean {
  if (comodines.length === 0 || palabras.length !== letras.length + comodines.length) return false;
  return palabras.every(({ rol }, i) =>
    i < letras.length ? rol.tipo === 'letra' && rol.indice === i : rol.tipo === 'comodin' && rol.indice === i - letras.length,
  );
}
