/** Frase con cada palabra marcada según su papel: letra de la patente, comodín o no calza. */

import type { ResultadoValidacion } from '../core/validador';
import { el } from './dom';

export function fraseMarcada(texto: string, resultado: ResultadoValidacion): HTMLSpanElement {
  const contenedor = el('span', { class: 'frase-marcada' });
  let posicion = 0;
  for (const p of resultado.palabras) {
    if (p.inicio > posicion) contenedor.append(texto.slice(posicion, p.inicio));
    const original = texto.slice(p.inicio, p.fin);
    if (p.rol.tipo === 'letra') {
      const [primera = '', ...resto] = [...original];
      contenedor.append(el('span', {}, el('span', { class: 'marca-letra' }, primera), resto.join('')));
    } else if (p.rol.tipo === 'comodin') {
      contenedor.append(el('span', { class: 'marca-comodin' }, original));
    } else if (p.rol.tipo === 'no-cumple') {
      contenedor.append(el('span', { class: 'marca-no' }, original));
    } else {
      contenedor.append(original);
    }
    posicion = p.fin;
  }
  if (posicion < texto.length) contenedor.append(texto.slice(posicion));
  return contenedor;
}

/** "A", "A y B", "A, B y C". */
export function listar(elementos: readonly string[]): string {
  if (elementos.length <= 1) return elementos.join('');
  return `${elementos.slice(0, -1).join(', ')} y ${elementos[elementos.length - 1]}`;
}
