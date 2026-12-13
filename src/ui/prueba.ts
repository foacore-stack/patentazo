/**
 * Puzzle de prueba para desarrollo (?patente=AB1234): acepta cualquier patente que calce con un
 * formato del paquete. Por defecto usa la del ejemplo de "Cómo jugar".
 */

import { fechaLocal } from '../core/fecha';
import { analizarPatente } from '../core/puzzle';
import type { PaquetePais, Puzzle } from '../core/tipos';

export function puzzleDePrueba(paquete: PaquetePais, texto = paquete.ejemplo.patente, consignaId?: string): Puzzle {
  const analizada = analizarPatente(texto, paquete);
  if (!analizada) throw new Error(`La patente "${texto}" no calza con ningún formato del paquete`);
  const consigna = paquete.consignas.find((c) => c.id === consignaId) ?? paquete.consignas[0];
  if (!consigna) throw new Error('El paquete no tiene consignas');
  return { fecha: fechaLocal(), indiceDia: 0, ...analizada, consigna };
}
