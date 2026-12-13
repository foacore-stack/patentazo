/**
 * Modelo de vista: traduce el resultado del validador a lo que muestra la pantalla.
 * Es puro (sin DOM) para poder probarlo.
 */

import type { ResultadoValidacion } from '../core/validador';
import type { Modo } from '../core/tipos';

/** Suficiente para 4-7 palabras largas y cabe bien en la imagen y en un chat. */
export const LIMITE_CARACTERES = 120;

export type EstadoCasilla = 'vacia' | 'siguiente' | 'cumple' | 'libre';

export interface Casilla {
  letra: string;
  palabra: string | null;
  estado: EstadoCasilla;
}

export interface FichaComodin {
  letra: string;
  palabra: string | null;
  usada: boolean;
}

export type Tono = 'neutro' | 'ok' | 'aviso';

export interface VistaFrase {
  casillas: Casilla[];
  comodines: FichaComodin[];
  /** Palabras que no encajan (en el orden escrito). */
  sobrantes: string[];
  mensaje: string;
  tono: Tono;
  caracteres: number;
  limite: number;
}

export interface DatosVista {
  letras: readonly string[];
  comodines: readonly string[];
  modo: Modo;
}

export function construirVista(texto: string, resultado: ResultadoValidacion, datos: DatosVista): VistaFrase {
  const { letras, comodines, modo } = datos;
  const libre = modo === 'libre';

  const casillas: Casilla[] = letras.map((letra) => ({ letra, palabra: null, estado: 'vacia' }));
  const fichas: FichaComodin[] = comodines.map((letra) => ({ letra, palabra: null, usada: false }));
  const sobrantes: string[] = [];

  for (const p of resultado.palabras) {
    const { rol } = p;
    if (rol.tipo === 'letra') {
      const casilla = casillas[rol.indice];
      if (casilla) {
        casilla.palabra = p.original;
        casilla.estado = libre ? 'libre' : 'cumple';
      }
    } else if (rol.tipo === 'comodin') {
      const ficha = fichas[rol.indice];
      if (ficha) {
        ficha.palabra = p.original;
        ficha.usada = true;
      }
    } else if (rol.tipo === 'no-cumple') {
      sobrantes.push(p.original);
    }
  }

  const siguiente = resultado.siguienteLetra;
  if (!libre && !resultado.valida && siguiente !== null) {
    const casilla = casillas[resultado.letrasCubiertas];
    if (casilla) casilla.estado = 'siguiente';
  }

  let mensaje: string;
  let tono: Tono = 'neutro';
  if (libre) {
    mensaje = resultado.problema === 'vacia' ? 'Modo sin validación: escribe lo que quieras.' : 'Modo sin validación: tu grupo decide si vale.';
  } else if (resultado.valida) {
    tono = 'ok';
    mensaje = fichas.some((f) => f.usada) ? '¡Cumple las reglas, con comodín!' : '¡Cumple las reglas!';
  } else if (resultado.problema === 'vacia') {
    mensaje = `Empieza con una palabra con ${siguiente ?? '…'}.`;
  } else if (resultado.problema === 'faltan-letras') {
    mensaje = `Vas bien. Sigue con la ${siguiente}.`;
  } else {
    tono = 'aviso';
    const primera = sobrantes[0] ?? '';
    mensaje =
      siguiente === null
        ? `«${primera}» sobra: ya están todas las letras. Puedes compartirla igual.`
        : `«${primera}» no calza: tocaba la ${siguiente}. Puedes compartirla igual.`;
  }

  // texto.length: la misma medida que usa maxlength del campo.
  return { casillas, comodines: fichas, sobrantes, mensaje, tono, caracteres: texto.length, limite: LIMITE_CARACTERES };
}
