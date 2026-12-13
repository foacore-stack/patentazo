/** Diálogo "Cómo jugar", con el ejemplo resuelto del paquete de país. */

import type { PaquetePais } from '../core/tipos';
import { validarFrase } from '../core/validador';
import { el } from './dom';
import { fraseMarcada, listar } from './frase';
import { crearPlaca } from './placa';

export interface ComoJugar {
  dialogo: HTMLDialogElement;
  abrir: () => void;
}

/** "01 = A, 02 = B … 27 = Z, y vuelve a empezar: 28 = A", según el alfabeto del paquete. */
function textoAlfabeto(paquete: PaquetePais): string {
  const letras = [...paquete.alfabeto].map((l) => paquete.escrituraComodin[l] ?? l);
  const n = letras.length;
  return `01 = ${letras[0]}, 02 = ${letras[1]} … ${n} = ${letras[n - 1]}, y vuelve a empezar: ${n + 1} = ${letras[0]}`;
}

function crearEjemplo(paquete: PaquetePais): HTMLElement {
  const e = paquete.ejemplo;
  const formato = paquete.formatos.find((f) => f.id === e.formatoId);
  const resultado = validarFrase(e.frase, { letras: e.letras, comodines: e.comodines, modo: 'flexible', equivalencias: paquete.equivalencias });
  const usadas = resultado.palabras.filter((p) => p.rol.tipo === 'comodin').map((p) => `«${p.original}»`);

  let explicacion = `${listar(e.letras)} van en orden.`;
  if (e.comodines.length > 0) {
    explicacion += ` Los números dan ${listar(e.comodines.map((c) => `la ${c}`))}`;
    explicacion += usadas.length === 0 ? '.' : `: ${listar(usadas)} ${usadas.length === 1 ? 'es la palabra' : 'son las palabras'} comodín.`;
  }

  return el(
    'div',
    { class: 'ejemplo' },
    crearPlaca(e.patente, formato?.mostrar ?? e.patente.replace(/./g, (c) => (/\d/.test(c) ? 'N' : 'L')), { chica: true }),
    el('p', { class: 'ejemplo-frase' }, el('small', {}, `Consigna: ${e.consigna}`)),
    el('p', { class: 'ejemplo-frase' }, fraseMarcada(e.frase, resultado)),
    el('p', {}, el('small', {}, explicacion)),
  );
}

export function crearComoJugar(paquete: PaquetePais): ComoJugar {
  const flexible = paquete.ayudaEquivalencias
    ? `La validación flexible acepta sonidos parecidos (${paquete.ayudaEquivalencias}…). Puedes cambiarla en «Ajustes».`
    : 'La validación flexible acepta sonidos parecidos. Puedes cambiarla en «Ajustes».';

  const dialogo = el(
    'dialog',
    { class: 'dialogo', 'aria-labelledby': 'titulo-como-jugar' },
    el(
      'form',
      { method: 'dialog', class: 'dialogo-contenido' },
      // autofocus en el título: el diálogo abre arriba en vez de saltar al botón del final.
      el('h2', { id: 'titulo-como-jugar', tabindex: '-1', autofocus: true }, 'Cómo jugar'),
      el('p', {}, 'Cada día hay una patente y una consigna. Escribe una frase en que cada palabra empiece con una letra de la patente, en el mismo orden.'),
      el(
        'ul',
        {},
        el(
          'li',
          {},
          'Los números son el ',
          el('strong', {}, 'comodín'),
          `: cada par de dígitos es una letra (${textoAlfabeto(paquete)}). Puedes meter una palabra extra con esa letra donde quieras. Es opcional.`,
        ),
        el('li', {}, flexible),
        el('li', {}, 'No hay puntaje ni ganador: compártela con tu grupo y que ellos decidan.'),
      ),
      crearEjemplo(paquete),
      el('p', {}, el('small', {}, 'Las patentes son ficticias y se generan al azar. Cualquier parecido con un vehículo real es casualidad.')),
      el('div', { class: 'dialogo-acciones' }, el('button', { class: 'boton boton-principal', value: 'cerrar' }, '¡A jugar!')),
    ),
  );

  // Cerrar al tocar el fondo.
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });

  const abrir = () => {
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
  };

  return { dialogo, abrir };
}
