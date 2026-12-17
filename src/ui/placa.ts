/**
 * Placa compacta que muestra la lectura completa: las letras y, en dorado, la letra comodín de cada
 * par de dígitos. Diseño genérico propio: sin escudo, sin "CHILE" y sin la tipografía oficial.
 */

import { el } from './dom';
import { piezasPlaca, type Casilla, type EstadoCasilla, type FichaComodin } from './vista';

export interface DatosPlaca {
  letras: readonly string[];
  digitos: string;
  comodines: readonly string[];
  /** Plantilla del formato, ej. "LL·LL·NN". */
  mostrar: string;
  /** Si viene, las fichas comodín son botones. usada: su letra ya está en la frase. */
  alTocar?: (letra: string, usada: boolean) => void;
}

export interface Placa {
  elemento: HTMLElement;
  /** Ilumina cada letra según cómo va la frase. */
  pintar: (casillas: readonly Casilla[], fichas: readonly FichaComodin[]) => void;
}

const DESCRIPCION: Record<EstadoCasilla, string> = {
  cumple: ': lista',
  escribiendo: ': la estás escribiendo',
  siguiente: ': va ahora',
  vacia: ': falta',
  libre: '',
};

export function crearPlaca({ letras, digitos, comodines, mostrar, alTocar }: DatosPlaca): Placa {
  const celdas = letras.map((letra) => {
    const estado = el('span', { class: 'sr' });
    return { nodo: el('li', { class: 'placa-letra' }, letra, estado), estado };
  });
  const fichas = comodines.map((letra) => {
    const nodo: HTMLElement = alTocar ? el('button', { type: 'button', class: 'placa-comodin' }) : el('span', { class: 'placa-comodin' });
    if (alTocar) {
      // El toque no le quita el foco a la frase: así no se cierra el teclado.
      nodo.addEventListener('mousedown', (evento) => evento.preventDefault());
      nodo.addEventListener('click', () => alTocar(letra, nodo.dataset['estado'] === 'cumple'));
    }
    return { letra, nodo, estado: el('span', { class: 'sr' }) };
  });

  const lista = el('ol', { class: 'placa-piezas' });
  for (const pieza of piezasPlaca(mostrar, digitos)) {
    if (pieza.tipo === 'letra') {
      const celda = celdas[pieza.indice];
      if (celda) lista.append(celda.nodo);
    } else if (pieza.tipo === 'separador') {
      lista.append(el('li', { class: 'placa-sep', 'aria-hidden': 'true' }, '•'));
    } else {
      const ficha = pieza.indice === null ? undefined : fichas[pieza.indice];
      if (!ficha) {
        lista.append(el('li', { class: 'placa-letra' }, pieza.digitos));
        continue;
      }
      ficha.nodo.append(
        el('span', { class: 'placa-digitos', 'aria-hidden': 'true' }, pieza.digitos),
        el('span', { class: 'sr' }, `${pieza.digitos}, comodín `),
        el('span', {}, ficha.letra, el('span', { class: 'placa-estrella', 'aria-hidden': 'true' }, '★')),
        ficha.estado,
      );
      lista.append(el('li', {}, ficha.nodo));
    }
  }

  return {
    elemento: el('div', { class: 'placa', role: 'group', 'aria-label': 'Patente' }, lista),
    pintar(casillas, usadas) {
      celdas.forEach(({ nodo, estado }, i) => {
        const e = casillas[i]?.estado ?? 'vacia';
        nodo.dataset['estado'] = e;
        estado.textContent = DESCRIPCION[e];
      });
      fichas.forEach(({ nodo, estado }, i) => {
        const usada = usadas[i]?.usada ?? false;
        nodo.dataset['estado'] = usada ? 'cumple' : 'vacia';
        estado.textContent = usada ? ': usado' : alTocar ? ': opcional, agregar a la frase' : ': opcional, sin usar';
      });
    },
  };
}
