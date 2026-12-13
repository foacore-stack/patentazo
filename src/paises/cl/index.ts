/** Paquete de país Chile: solo une los JSON; toda la lógica está en src/core. */

import { crearPaquete } from '../../core/paquete';
import bloqueo from './bloqueo.json';
import consignas from './consignas.json';
import equivalencias from './equivalencias.json';
import pais from './pais.json';

export const paqueteChile = crearPaquete({ pais, equivalencias, bloqueo, consignas });
