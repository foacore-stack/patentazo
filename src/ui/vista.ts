/**
 * Modelo de vista: traduce el resultado del validador a lo que muestra la pantalla.
 * Es puro (sin DOM) para poder probarlo.
 */

import { paresDeDigitos } from '../core/comodin';
import type { ResultadoValidacion } from '../core/validador';
import type { Modo } from '../core/tipos';

/** Suficiente para 4-7 palabras largas y cabe bien en la imagen y en un chat. */
export const LIMITE_CARACTERES = 120;

export type EstadoCasilla = 'vacia' | 'siguiente' | 'escribiendo' | 'cumple' | 'libre';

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
  /** Patente completa. Nunca en modo libre, porque no se valida nada. */
  gano: boolean;
  mensaje: string;
  tono: Tono;
  caracteres: number;
  limite: number;
}

export interface DatosVista {
  letras: readonly string[];
  comodines: readonly string[];
  modo: Modo;
  /** true si la última palabra podría seguir creciendo: no se juzga todavía. */
  escribiendo?: boolean;
}

/** ¿La frase termina en espacio o puntuación? Entonces la última palabra ya está terminada. */
export const frasePausada = (texto: string) => !/[\p{L}\p{N}\p{M}'’-]$/u.test(texto);

export function construirVista(texto: string, resultado: ResultadoValidacion, datos: DatosVista): VistaFrase {
  const { letras, comodines, modo } = datos;
  const libre = modo === 'libre';
  const siguiente = resultado.siguienteLetra;
  const ultima = datos.escribiendo && !libre ? resultado.palabras[resultado.palabras.length - 1] : undefined;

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
        ficha.usada = !libre; // sin validación no se sabe si la palabra es el comodín
      }
    } else if (rol.tipo === 'no-cumple') {
      sobrantes.push(p.original);
    }
  }

  // Con una sola letra de la última palabra todavía no se celebra.
  const recienEmpieza = ultima?.rol.tipo === 'letra' && ultima.clave.length === 1;
  const gano = !libre && resultado.valida && !recienEmpieza;
  if (ultima?.rol.tipo === 'letra' && !gano) {
    const casilla = casillas[ultima.rol.indice];
    if (casilla) casilla.estado = 'escribiendo';
  }
  if (!libre && !resultado.valida && siguiente !== null) {
    const casilla = casillas[resultado.letrasCubiertas];
    if (casilla) casilla.estado = 'siguiente';
  }

  // La única palabra que no calza es la que se está escribiendo: puede cambiar ("c" → "chao").
  const dudosa = ultima?.rol.tipo === 'no-cumple' && sobrantes.length === 1;

  let mensaje: string;
  let tono: Tono = 'neutro';
  if (libre) {
    mensaje = resultado.problema === 'vacia' ? 'Modo sin validación: escribe lo que quieras.' : 'Modo sin validación: tu grupo decide si vale.';
  } else if (gano) {
    tono = 'ok';
    mensaje = '¡Patente completa!';
  } else if (resultado.valida) {
    mensaje = 'Última palabra…';
  } else if (resultado.problema === 'vacia') {
    mensaje = `Empieza con la ${siguiente ?? '…'}.${comodines.length > 0 ? ' Toca la ★ si te sirve.' : ''}`;
  } else if (ultima?.rol.tipo === 'comodin' && ultima.clave.length === 1) {
    mensaje = `Completa tu palabra con ${comodines[ultima.rol.indice]}.`;
  } else if (resultado.problema === 'faltan-letras') {
    mensaje = `Vas bien. Sigue con la ${siguiente}.`;
  } else if (dudosa) {
    mensaje = siguiente === null ? 'Ya están todas las letras.' : `Ahora va la ${siguiente}.`;
  } else {
    tono = 'aviso';
    const primera = sobrantes[0] ?? '';
    mensaje =
      siguiente === null
        ? `«${primera}» sobra: ya están todas las letras. Puedes compartirla igual.`
        : `«${primera}» no calza: tocaba la ${siguiente}. Puedes compartirla igual.`;
  }

  // texto.length: la misma medida que usa maxlength del campo.
  return { casillas, comodines: fichas, sobrantes, gano, mensaje, tono, caracteres: texto.length, limite: LIMITE_CARACTERES };
}

export type PiezaPlaca =
  | { tipo: 'letra'; indice: number }
  | { tipo: 'separador' }
  /** indice = comodín que da ese par, o null si el par es 00. */
  | { tipo: 'digitos'; digitos: string; indice: number | null };

/** Piezas de la placa según la plantilla del formato: "LL·LL·NN" con "25". */
export function piezasPlaca(mostrar: string, digitos: string): PiezaPlaca[] {
  const pares = paresDeDigitos(digitos);
  const piezas: PiezaPlaca[] = [];
  let letra = 0;
  let par = 0;
  let comodin = 0;
  for (const parte of mostrar.match(/L|N{1,2}|[^LN]/gu) ?? []) {
    if (parte === 'L') piezas.push({ tipo: 'letra', indice: letra++ });
    else if (parte.startsWith('N')) {
      piezas.push({ tipo: 'digitos', digitos: digitos.slice(par * 2, par * 2 + 2), indice: pares[par] === 0 ? null : comodin++ });
      par++;
    } else piezas.push({ tipo: 'separador' });
  }
  return piezas;
}
