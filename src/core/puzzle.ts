/** Puzzle del día: mismo resultado para todos los jugadores en la misma fecha local. */

import { comodinesDeDigitos } from './comodin';
import { consignaDelDia } from './consigna';
import { diaSemana, indiceDia } from './fecha';
import { generarPatente } from './patente';
import type { FormatoPatente, PaquetePais, Puzzle } from './tipos';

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
