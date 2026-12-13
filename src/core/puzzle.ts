/** Puzzle del día: mismo resultado para todos los jugadores en la misma fecha local. */

import { comodinesDeDigitos } from './comodin';
import { consignaDelDia } from './consigna';
import { diaSemana, indiceDia } from './fecha';
import { generarPatente, regexFormato } from './patente';
import type { FormatoPatente, PaquetePais, Patente, Puzzle } from './tipos';

export interface PatenteAnalizada {
  formato: FormatoPatente;
  patente: Patente;
  comodines: string[];
}

/**
 * Reconoce una patente escrita a mano (ej. "kd·cx·32") con el primer formato del paquete que calce.
 * Devuelve null si no calza con ninguno.
 */
export function analizarPatente(
  texto: string,
  paquete: Pick<PaquetePais, 'formatos' | 'alfabeto' | 'escrituraComodin'>,
): PatenteAnalizada | null {
  const limpio = texto.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
  const formato = paquete.formatos.find((f) => regexFormato(f).test(limpio));
  if (!formato) return null;
  const caracteres = [...limpio];
  const letras = caracteres.filter((_, i) => formato.patron[i] === 'L');
  const digitos = caracteres.filter((_, i) => formato.patron[i] === 'N').join('');
  return {
    formato,
    patente: { formatoId: formato.id, texto: limpio, letras, digitos },
    comodines: comodinesDeDigitos(digitos, paquete.alfabeto, paquete.escrituraComodin),
  };
}

export function formatoDelDia(fecha: string, paquete: PaquetePais): FormatoPatente {
  const id = paquete.formatoPorDiaSemana[diaSemana(fecha)];
  const formato = paquete.formatos.find((f) => f.id === id);
  if (!formato) throw new Error(`No hay formato "${id}" para el ${fecha}`);
  return formato;
}

export function puzzleDelDia(fecha: string, paquete: PaquetePais): Puzzle {
  const indice = indiceDia(fecha, paquete.fechaInicio);
  const formato = formatoDelDia(fecha, paquete);
  const patente = generarPatente(formato, `${paquete.sal}|${fecha}|patente`, paquete.bloqueo);
  return {
    fecha,
    indiceDia: indice,
    formato,
    patente,
    comodines: comodinesDeDigitos(patente.digitos, paquete.alfabeto, paquete.escrituraComodin),
    consigna: consignaDelDia(paquete.consignas, indice, paquete.sal),
  };
}
