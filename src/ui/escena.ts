/** Piezas de la escena: el cartel de carretera con la consigna y el auto con la patente. */

import dibujoAuto from '../arte/auto.svg?raw';
import { el } from './dom';

/** Convierte un SVG propio del proyecto en un nodo, sin innerHTML. Es decorativo. */
function nodoSvg(fuente: string, clase: string): SVGElement {
  const svg = document.importNode(new DOMParser().parseFromString(fuente, 'image/svg+xml').documentElement, true);
  svg.setAttribute('class', clase);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg as unknown as SVGElement;
}

export function crearCartel(consigna: string): HTMLElement {
  return el(
    'div',
    { class: 'cartel' },
    el('h2', { class: 'cartel-texto' }, el('span', { class: 'sr' }, 'Consigna: '), consigna),
  );
}

/**
 * Auto con la placa encima. Con el teclado abierto la hoja de estilos esconde el dibujo y deja solo
 * el parachoques (las luces son de ese modo).
 */
export function crearAuto(placa: HTMLElement): HTMLElement {
  const luz = () => el('span', { class: 'luz', 'aria-hidden': 'true' });
  return el('div', { class: 'auto' }, nodoSvg(dibujoAuto, 'auto-dibujo'), el('div', { class: 'parachoques' }, luz(), placa, luz()));
}
