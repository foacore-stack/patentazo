/** Placa dibujada con un diseño genérico propio: sin escudo, sin "CHILE" y sin la tipografía oficial. */

import { formatearPatente } from '../core/patente';
import { el } from './dom';

export interface OpcionesPlaca {
  chica?: boolean;
  pie?: string;
}

export function crearPlaca(texto: string, mostrar: string, opciones: OpcionesPlaca = {}): HTMLElement {
  const visible = el('span', { class: 'placa-texto', 'aria-hidden': 'true' });
  for (const c of formatearPatente(texto, mostrar)) {
    visible.append(c === '·' ? el('span', { class: 'placa-sep' }, '•') : c);
  }
  return el(
    'div',
    {
      class: opciones.chica ? 'placa placa-chica' : 'placa',
      role: 'img',
      'aria-label': `Patente ${[...texto].join(' ')}`,
    },
    el('div', { class: 'placa-marco' }, visible, el('span', { class: 'placa-pie', 'aria-hidden': 'true' }, opciones.pie ?? 'Patentazo')),
  );
}
