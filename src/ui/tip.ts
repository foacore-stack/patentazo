/**
 * Empujón antes de compartir: si la frase vale pero no va "al pie de la letra", muestra la lectura
 * completa de la patente. Como mucho una vez al día, y nunca más después de lograrlo.
 */

import { lecturaCompleta } from '../core/lectura';
import { el } from './dom';

export interface CondicionesTip {
  gano: boolean;
  alPieDeLaLetra: boolean;
  hayComodin: boolean;
  /** ¿Logró "al pie de la letra" alguna vez? */
  logroAlPie: boolean;
  /** Último día en que se mostró, "AAAA-MM-DD". */
  ultimoTip: string | null;
  hoy: string;
}

export function tocaTip(c: CondicionesTip): boolean {
  return c.gano && c.hayComodin && !c.alPieDeLaLetra && !c.logroAlPie && c.ultimoTip !== c.hoy;
}

/** "P F G G O★" */
export function textoLectura(letras: readonly string[], comodines: readonly string[]): string {
  return lecturaCompleta(letras, comodines)
    .map((l) => (l.esComodin ? `${l.letra}★` : l.letra))
    .join(' ');
}

export interface Tip {
  dialogo: HTMLDialogElement;
  /** Muestra el aviso; alSeguir corre si el jugador prefiere compartir la frase tal como está. */
  abrir: (alSeguir: () => void) => void;
}

export function crearTip(lectura: string, alEditar: () => void): Tip {
  let seguir = () => {};
  const botonEditar = el('button', { type: 'button', class: 'boton' }, 'Editar frase');
  const botonSeguir = el('button', { type: 'button', class: 'boton boton-principal' }, 'Compartir así');
  const dialogo = el(
    'dialog',
    { class: 'dialogo tip', 'aria-labelledby': 'tip-titulo' },
    el(
      'div',
      { class: 'dialogo-contenido' },
      el('h2', { id: 'tip-titulo' }, 'Tip: lee la patente completa'),
      el('p', { class: 'tip-lectura' }, lectura),
      el('p', {}, 'Una palabra por letra, en ese orden, y ganas el bonus más alto: 🎯 al pie de la letra.'),
      el('div', { class: 'dialogo-acciones' }, botonEditar, botonSeguir),
    ),
  );
  // Se cierra antes de actuar: copiar y compartir exigen ocurrir dentro del toque del jugador.
  botonSeguir.addEventListener('click', () => {
    dialogo.close();
    seguir();
  });
  botonEditar.addEventListener('click', () => {
    dialogo.close();
    alEditar();
  });
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
  return {
    dialogo,
    abrir(alSeguir) {
      seguir = alSeguir;
      if (typeof dialogo.showModal === 'function') dialogo.showModal();
      else dialogo.setAttribute('open', '');
    },
  };
}
