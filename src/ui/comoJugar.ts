/** Diálogo "Cómo jugar", con un ejemplo que usa el comodín. */

import { el } from './dom';
import { crearPlaca } from './placa';

/** Resalta la primera letra de una palabra que cubre una letra de la patente. */
const letra = (palabra: string) => el('span', {}, el('span', { class: 'marca-letra' }, palabra.charAt(0)), palabra.slice(1));
const comodin = (palabra: string) => el('span', { class: 'marca-comodin' }, palabra);

export interface ComoJugar {
  dialogo: HTMLDialogElement;
  abrir: () => void;
}

export function crearComoJugar(): ComoJugar {
  const ejemplo = el(
    'div',
    { class: 'ejemplo' },
    crearPlaca('KDCX32', 'LL·LL·NN', { chica: true }),
    el('p', { class: 'ejemplo-frase' }, el('small', {}, 'Consigna: Qué le dirías al carabinero que te detuvo')),
    el(
      'p',
      { class: 'ejemplo-frase' },
      letra('Kilometraje'),
      ' ',
      letra('defectuoso,'),
      ' ',
      comodin('el'),
      ' ',
      letra('carabinero'),
      ' ',
      letra('xequee'),
    ),
    el('p', {}, el('small', {}, 'K, D, C y X van en orden. El 32 da la E: «el» es la palabra comodín.')),
  );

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
          ': cada par de dígitos es una letra (01 = A, 02 = B … 27 = Z, y vuelve a empezar: 28 = A). Puedes meter una palabra extra con esa letra donde quieras. Es opcional.',
        ),
        el('li', {}, 'La validación flexible acepta sonidos parecidos (K = C, X = CH, B = V…). Puedes cambiarla en «Ajustes».'),
        el('li', {}, 'No hay puntaje ni ganador: compártela con tu grupo y que ellos decidan.'),
      ),
      ejemplo,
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
