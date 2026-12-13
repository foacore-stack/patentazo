/**
 * Imagen para pegar en chats: placa, comodín, consigna y frase, dibujada en canvas en el
 * navegador (no pasa por ningún servidor). Siempre en tema claro, cuadrada de 1080 px.
 */

import { partirEnLineas } from './lineas';
import { formatearFechaCorta, limpiarFrase, lineaComodin } from './texto';

export interface DatosImagen {
  juego: string;
  fecha: string;
  /** Patente formateada, ej. "KD·CX·32". */
  patente: string;
  comodines: readonly string[];
  consigna: string;
  frase: string;
  pie: string;
}

const LADO = 1080;
const CENTRO = LADO / 2;
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const FUENTE_PLACA = '"Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", Arial, sans-serif';
const COLOR = {
  fondo: '#f4f2ec',
  texto: '#1c1b19',
  suave: '#57544d',
  placa: '#fbfbf8',
  borde: '#1a1a1a',
  comodinFondo: '#fdebc8',
  comodinBorde: '#a8620a',
  comodinTexto: '#5c3500',
};

function rectanguloRedondeado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function dibujarImagen(ctx: CanvasRenderingContext2D, d: DatosImagen): void {
  const medir = (s: string) => ctx.measureText(s).width;

  ctx.fillStyle = COLOR.fondo;
  ctx.fillRect(0, 0, LADO, LADO);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Cabecera
  ctx.fillStyle = COLOR.suave;
  ctx.font = `600 34px ${FUENTE}`;
  ctx.fillText(`${d.juego.toUpperCase()} · ${formatearFechaCorta(d.fecha)}`, CENTRO, 80);

  // Placa
  const pw = 820;
  const ph = 290;
  const px = (LADO - pw) / 2;
  const py = 130;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rectanguloRedondeado(ctx, px, py, pw, ph, 28);
  ctx.fillStyle = COLOR.placa;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLOR.borde;
  rectanguloRedondeado(ctx, px, py, pw, ph, 28);
  ctx.stroke();
  ctx.lineWidth = 4;
  rectanguloRedondeado(ctx, px + 18, py + 18, pw - 36, ph - 36, 16);
  ctx.stroke();

  let tamano = 200;
  ctx.font = `700 ${tamano}px ${FUENTE_PLACA}`;
  while (medir(d.patente) > pw - 120 && tamano > 80) {
    tamano -= 6;
    ctx.font = `700 ${tamano}px ${FUENTE_PLACA}`;
  }
  ctx.fillStyle = COLOR.borde;
  ctx.fillText(d.patente, CENTRO, py + ph / 2 - 12);
  ctx.font = `600 22px ${FUENTE}`;
  ctx.fillText(d.juego.toUpperCase().split('').join(' '), CENTRO, py + ph - 42);

  // Comodín
  let y = 500;
  const comodin = lineaComodin(d.comodines);
  if (comodin) {
    const texto = comodin.charAt(0).toUpperCase() + comodin.slice(1);
    ctx.font = `700 36px ${FUENTE}`;
    const ancho = medir(texto) + 64;
    rectanguloRedondeado(ctx, CENTRO - ancho / 2, y - 36, ancho, 72, 16);
    ctx.fillStyle = COLOR.comodinFondo;
    ctx.fill();
    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLOR.comodinBorde;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLOR.comodinTexto;
    ctx.fillText(texto, CENTRO, y);
    y += 80;
  }

  // Consigna (máximo 2 líneas)
  ctx.font = `500 38px ${FUENTE}`;
  ctx.fillStyle = COLOR.suave;
  const consigna = partirEnLineas(d.consigna, medir, 900).slice(0, 2);
  for (const linea of consigna) {
    y += 50;
    ctx.fillText(linea, CENTRO, y);
  }

  // Frase: la letra más grande que quepa en el espacio restante.
  const arriba = y + 60;
  const abajo = 990;
  const frase = `«${limpiarFrase(d.frase)}»`;
  let lineas: string[] = [];
  let alto = 0;
  for (const t of [80, 72, 64, 56, 50, 44, 38, 32]) {
    ctx.font = `700 ${t}px ${FUENTE}`;
    lineas = partirEnLineas(frase, medir, 940);
    alto = t * 1.25;
    tamano = t;
    if (lineas.length * alto <= abajo - arriba) break;
  }
  ctx.font = `700 ${tamano}px ${FUENTE}`;
  ctx.fillStyle = COLOR.texto;
  const inicio = arriba + (abajo - arriba - lineas.length * alto) / 2 + alto / 2;
  lineas.forEach((linea, i) => ctx.fillText(linea, CENTRO, inicio + i * alto));

  // Pie
  ctx.font = `400 24px ${FUENTE}`;
  ctx.fillStyle = COLOR.suave;
  ctx.fillText(d.pie, CENTRO, 1040);
}

export async function generarImagen(d: DatosImagen): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar la imagen');
  dibujarImagen(ctx, d);
  return new Promise((resolver, rechazar) =>
    canvas.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error('No se pudo crear la imagen'))), 'image/png'),
  );
}

export type ResultadoImagen = 'compartida' | 'descargada' | 'cancelada';

/** En pantallas táctiles con hoja de compartir que acepta archivos la usa; si no (escritorio), descarga el PNG. */
export async function compartirImagen(blob: Blob, nombre: string): Promise<ResultadoImagen> {
  const archivo = new File([blob], nombre, { type: 'image/png' });
  const tactil = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (tactil && typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] });
      return 'compartida';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelada';
      // Otro error: se ofrece la descarga.
    }
  }
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'descargada';
}
