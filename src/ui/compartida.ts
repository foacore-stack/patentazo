/** Vista de una frase que llegó por enlace: no se guarda nada; un botón lleva al juego de hoy. */

import type { Modo, PaquetePais, Puzzle } from '../core/tipos';
import { validarFrase } from '../core/validador';
import { el } from './dom';
import { fraseMarcada } from './frase';
import { crearPlaca } from './placa';

export interface OpcionesCompartida {
  raiz: HTMLElement;
  puzzle: Puzzle;
  paquete: PaquetePais;
  frase: string;
  modo: Modo;
  subtitulo: string;
  alJugar: () => void;
}

export function montarCompartida(op: OpcionesCompartida): void {
  const { puzzle } = op;
  const resultado = validarFrase(op.frase, {
    letras: puzzle.patente.letras,
    comodines: puzzle.comodines,
    modo: op.modo,
    equivalencias: op.paquete.equivalencias,
  });

  const comodin =
    puzzle.comodines.length > 0
      ? el(
          'ul',
          { class: 'fichas', 'aria-label': 'Comodín' },
          ...puzzle.comodines.map((c) =>
            el('li', { class: 'ficha' }, el('span', { class: 'sr' }, 'Comodín '), el('span', { class: 'ficha-letra' }, c), el('span', { 'aria-hidden': 'true' }, '★')),
          ),
        )
      : null;

  const estado =
    op.modo === 'libre'
      ? null
      : el(
          'p',
          { class: 'estado', 'data-tono': resultado.valida ? 'ok' : 'aviso' },
          resultado.valida ? '¡Cumple las reglas!' : 'No sigue todas las letras, pero aquí no hay jueces.',
        );

  const jugar = el('button', { type: 'button', class: 'boton boton-principal' }, 'Jugar la de hoy');
  jugar.addEventListener('click', op.alJugar);

  op.raiz.replaceChildren(
    el(
      'main',
      { class: 'app compartida' },
      el('header', { class: 'cabecera' }, el('h1', {}, 'Patentazo')),
      el('p', { class: 'subtitulo' }, op.subtitulo),
      crearPlaca(puzzle.patente.texto, puzzle.formato.mostrar),
      comodin ? el('section', { class: 'comodin' }, comodin) : null,
      el(
        'p',
        { class: 'consigna' },
        el('span', { class: 'consigna-etiqueta' }, 'Consigna'),
        el('span', { class: 'consigna-texto' }, puzzle.consigna.texto),
      ),
      el('blockquote', { class: 'frase-compartida' }, '«', fraseMarcada(op.frase, resultado), '»'),
      estado,
      jugar,
      el(
        'footer',
        { class: 'pie' },
        el('p', {}, 'Esta frase venía en el enlace: no se guarda ni se envía a ningún servidor.'),
        el('p', {}, 'Patente ficticia generada al azar; cualquier parecido con un vehículo real es casualidad.'),
      ),
    ),
  );
  jugar.focus();
}
