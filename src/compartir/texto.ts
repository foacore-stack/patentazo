/** Texto para pegar en un chat: patente, comodín, consigna, frase, puntos y el link del juego. */

export interface PuntajeCompartido {
  total: number;
  /** Con su icono, ej. "💨 Turbo". */
  medalla: string;
  alPieDeLaLetra: boolean;
}

export interface DatosCompartir {
  juego: string;
  /** "AAAA-MM-DD" */
  fecha: string;
  /** Patente ya formateada, ej. "KD·CX·32". */
  patente: string;
  comodines: readonly string[];
  consigna: string;
  frase: string;
  /** Solo si la frase completó la patente. */
  puntaje?: PuntajeCompartido | null;
  url?: string;
}

export function formatearFechaCorta(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}-${mes}-${anio}`;
}

export const limpiarFrase = (frase: string) => frase.replace(/\s+/g, ' ').trim();

/** Link simple del juego: sin la frase (#f=…), parámetros ni index.html. */
export const linkDelJuego = (direccion: string) => direccion.replace(/[?#].*$/, '').replace(/index\.html$/, '');

function lineaComodin(comodines: readonly string[]): string {
  if (comodines.length === 0) return '';
  return `${comodines.length === 1 ? 'comodín' : 'comodines'}: ${comodines.join(', ')}`;
}

export function textoParaCompartir(d: DatosCompartir): string {
  const comodin = lineaComodin(d.comodines);
  const lineas = [
    `${d.juego} · ${formatearFechaCorta(d.fecha)}`,
    comodin ? `🚗 ${d.patente} · ${comodin}` : `🚗 ${d.patente}`,
    d.consigna,
    `«${limpiarFrase(d.frase)}»`,
  ];
  if (d.puntaje) {
    lineas.push(`⭐ ${d.puntaje.total} puntos · ${d.puntaje.medalla}`);
    if (d.puntaje.alPieDeLaLetra) lineas.push('🎯 Al pie de la letra');
  }
  if (d.url) lineas.push(d.url);
  return lineas.join('\n');
}
