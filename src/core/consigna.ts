/**
 * Consigna del día: las consignas activas se ordenan por id, se barajan una sola vez con la sal del
 * paquete y se recorren en círculo. Así ninguna se repite antes de pasar por todas.
 */

import { normalizarTexto } from './normalizar';
import { barajar, crearRng } from './rng';
import type { Consigna } from './tipos';

export const MINIMO_RECOMENDADO = 365;

export function ordenConsignas(consignas: readonly Consigna[], sal: string): Consigna[] {
  const activas = consignas.filter((c) => c.activa).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return barajar(crearRng(`${sal}|consignas`), activas);
}

export function consignaDelDia(consignas: readonly Consigna[], indiceDia: number, sal: string): Consigna {
  const orden = ordenConsignas(consignas, sal);
  if (orden.length === 0) throw new Error('No hay consignas activas en el banco');
  const n = orden.length;
  return orden[((indiceDia % n) + n) % n] as Consigna;
}

export interface InformeBanco {
  errores: string[];
  avisos: string[];
}

const comparable = (texto: string) =>
  normalizarTexto(texto)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function verificarBanco(consignas: readonly Consigna[], tipos: Readonly<Record<string, string>>): InformeBanco {
  const errores: string[] = [];
  const avisos: string[] = [];
  const ids = new Set<string>();
  const textos = new Map<string, string>();

  for (const c of consignas) {
    if (!c.id || c.id.trim() === '') errores.push('Hay una consigna sin id');
    else if (ids.has(c.id)) errores.push(`Id repetido: ${c.id}`);
    else ids.add(c.id);

    if (!(c.tipo in tipos)) errores.push(`Tipo desconocido "${c.tipo}" en la consigna ${c.id}`);

    const t = comparable(c.texto ?? '');
    if (t === '') {
      errores.push(`Texto vacío en la consigna ${c.id}`);
    } else {
      const previo = textos.get(t);
      if (previo !== undefined) errores.push(`Texto repetido en la consigna ${c.id} (igual a ${previo})`);
      else textos.set(t, c.id);
    }
  }

  const activas = consignas.filter((c) => c.activa).length;
  if (activas === 0) errores.push('No hay consignas activas');
  else if (activas < MINIMO_RECOMENDADO) {
    avisos.push(
      `El banco tiene ${activas} consignas activas; con menos de ${MINIMO_RECOMENDADO} se repiten dentro del año (cada ${activas} días).`,
    );
  }
  return { errores, avisos };
}
