/** Verifica un rango de días: patentes válidas, formatos según calendario y consignas sin repetir. */

import { comodinesDeDigitos } from './comodin';
import { diaSemana, sumarDias } from './fecha';
import { puzzleDelDia } from './puzzle';
import type { PaquetePais } from './tipos';

export interface DiaVerificado {
  fecha: string;
  formatoId: string;
  patente: string;
  comodines: string[];
  consignaId: string;
}

export interface InformeVerificacion {
  dias: DiaVerificado[];
  errores: string[];
  conteoFormatos: Record<string, number>;
  /** Menor distancia en días entre dos apariciones de la misma consigna; null si no se repite ninguna. */
  distanciaMinimaRepeticion: number | null;
}

export function verificarPeriodo(paquete: PaquetePais, desde: string, cantidad: number): InformeVerificacion {
  const dias: DiaVerificado[] = [];
  const errores: string[] = [];
  const conteoFormatos: Record<string, number> = {};
  const ultimaVez = new Map<string, number>();
  let distanciaMinimaRepeticion: number | null = null;
  const activas = paquete.consignas.filter((c) => c.activa).length;

  for (let d = 0; d < cantidad; d++) {
    const fecha = sumarDias(desde, d);
    let puzzle;
    try {
      puzzle = puzzleDelDia(fecha, paquete);
    } catch (e) {
      errores.push(`${fecha}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    const { formato, patente, comodines, consigna } = puzzle;
    const error = (msg: string) => errores.push(`${fecha} (${patente.texto}): ${msg}`);

    const esperado = paquete.formatoPorDiaSemana[diaSemana(fecha)];
    if (formato.id !== esperado) error(`formato ${formato.id}, se esperaba ${esperado}`);
    if (!formato.activo) error(`formato ${formato.id} no está activo`);

    const regex = new RegExp(
      `^${[...formato.patron].map((c) => (c === 'L' ? `[${formato.letras}]` : '\\d')).join('')}$`,
      'u',
    );
    if (!regex.test(patente.texto)) error(`no cumple el patrón ${formato.patron}`);
    const numero = Number(patente.digitos);
    if (numero < formato.numeroMin || numero > formato.numeroMax) error(`número ${numero} fuera de rango`);
    const letras = patente.letras.join('');
    for (const b of paquete.bloqueo) if (letras.includes(b)) error(`contiene la combinación bloqueada ${b}`);

    const recalculados = comodinesDeDigitos(patente.digitos, paquete.alfabeto, paquete.escrituraComodin);
    if (recalculados.join() !== comodines.join()) error('comodines no coinciden con los dígitos');
    if (comodines.length > Math.ceil(patente.digitos.length / 2)) error('demasiados comodines');

    if (!consigna.activa) error(`consigna ${consigna.id} no está activa`);
    const previa = ultimaVez.get(consigna.id);
    if (previa !== undefined) {
      const distancia = d - previa;
      distanciaMinimaRepeticion = Math.min(distanciaMinimaRepeticion ?? Infinity, distancia);
      if (distancia < activas) error(`consigna ${consigna.id} se repite a los ${distancia} días`);
    }
    ultimaVez.set(consigna.id, d);

    conteoFormatos[formato.id] = (conteoFormatos[formato.id] ?? 0) + 1;
    dias.push({ fecha, formatoId: formato.id, patente: patente.texto, comodines, consignaId: consigna.id });
  }

  return { dias, errores, conteoFormatos, distanciaMinimaRepeticion };
}
