/**
 * Registro de paquetes de país. Para agregar uno: crea src/paises/<id>/ copiando la estructura de
 * src/paises/cl/, impórtalo aquí y compila con VITE_PAIS=<id>.
 */

import type { PaquetePais } from '../core/tipos';
import { paqueteChile } from './cl';

export const paquetes: Readonly<Record<string, PaquetePais>> = {
  [paqueteChile.id]: paqueteChile,
};

export const PAIS_POR_DEFECTO = paqueteChile.id;

export function elegirPaquete(id: string | undefined): PaquetePais {
  const elegido = id && id.trim() !== '' ? id.trim() : PAIS_POR_DEFECTO;
  const paquete = paquetes[elegido];
  if (!paquete) throw new Error(`No hay paquete de país "${elegido}". Disponibles: ${Object.keys(paquetes).join(', ')}`);
  return paquete;
}
