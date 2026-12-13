/** Texto para pegar en un chat: patente, comodín, consigna y frase. */

export interface DatosCompartir {
  juego: string;
  /** "AAAA-MM-DD" */
  fecha: string;
  /** Patente ya formateada, ej. "KD·CX·32". */
  patente: string;
  comodines: readonly string[];
  consigna: string;
  frase: string;
  url?: string;
}

export function formatearFechaCorta(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}-${mes}-${anio}`;
}

export const limpiarFrase = (frase: string) => frase.replace(/\s+/g, ' ').trim();

export function lineaComodin(comodines: readonly string[]): string {
  if (comodines.length === 0) return '';
  return comodines.length === 1 ? `comodín: ${comodines[0]}` : `comodines: ${comodines.join(' y ')}`;
}

export function textoParaCompartir(d: DatosCompartir): string {
  const comodin = lineaComodin(d.comodines);
  const lineas = [
    `${d.juego} · ${formatearFechaCorta(d.fecha)}`,
    comodin ? `🚗 ${d.patente} · ${comodin}` : `🚗 ${d.patente}`,
    d.consigna,
    `«${limpiarFrase(d.frase)}»`,
  ];
  if (d.url) lineas.push(d.url);
  return lineas.join('\n');
}
