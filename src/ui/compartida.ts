/** Vista de una frase que llegó por enlace: no se guarda nada; un botón lleva al juego de hoy. */

import type { Modo, PaquetePais, Puzzle } from '../core/tipos';
import { validarFrase } from '../core/validador';
import { el } from './dom';
import { crearAuto, crearCartel } from './escena';
import { fraseMarcada } from './frase';
import { crearPlaca } from './placa';
import { construirVista } from './vista';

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
  const reglas = {
    letras: puzzle.patente.letras,
    comodines: puzzle.comodines,
    modo: op.modo,
    equivalencias: op.paquete.equivalencias,
  };
  const resultado = validarFrase(op.frase, reglas);
  const vista = construirVista(op.frase, resultado, reglas);
  const placa = crearPlaca({ ...puzzle.patente, comodines: puzzle.comodines, mostrar: puzzle.formato.mostrar });
  placa.pintar(vista.casillas, vista.comodines);

  const estado =
    op.modo === 'libre'
      ? null
      : el(
          'p',
          { class: 'estado', 'data-tono': vista.gano ? 'ok' : 'aviso' },
          vista.gano ? vista.mensaje : 'No sigue todas las letras, pero aquí no hay jueces.',
        );

  const jugar = el('button', { type: 'button', class: 'boton boton-principal' }, 'Jugar la de hoy');
  jugar.addEventListener('click', op.alJugar);

  op.raiz.replaceChildren(
    el(
      'main',
      { class: 'app compartida' },
      el(
        'div',
        { class: 'escena' },
        el('header', { class: 'cabecera' }, el('h1', {}, 'Patentazo')),
        el('p', { class: 'subtitulo' }, op.subtitulo),
        el(
          'div',
          { class: 'letrero' },
          crearCartel(puzzle.consigna.texto),
          el('blockquote', { class: 'calcomania frase-compartida' }, '«', fraseMarcada(op.frase, resultado), '»'),
        ),
        el('div', { class: 'resultado' }, estado),
        crearAuto(placa.elemento),
        el('div', { class: 'compartir' }, jugar),
      ),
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
