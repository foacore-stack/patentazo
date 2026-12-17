/**
 * Crea el PNG para pegar en chats y lo comparte o descarga. Todo ocurre en el navegador: no pasa
 * por ningún servidor. El dibujo está en dibujo.ts.
 */

import dibujoAuto from '../arte/auto.svg?raw';
import { AUTO, dibujarImagen, FUENTE_IMAGEN, LADO, type DatosImagen } from './dibujo';

/**
 * Espera la tipografía del juego. ready por sí solo no basta: si nada la ha pedido todavía, el
 * canvas dibujaría con la del teléfono. Si no se puede cargar, se sigue con la de respaldo.
 */
async function esperarFuente(): Promise<void> {
  try {
    await document.fonts.load(`700 40px ${FUENTE_IMAGEN}`, 'AÑáñ«»');
    await document.fonts.ready;
  } catch {
    // Sin conexión al archivo de la fuente: se usa la de respaldo.
  }
}

/** El mismo SVG del juego, al tamaño final para que no se vea borroso. */
async function cargarAuto(): Promise<HTMLImageElement> {
  const fuente = dibujoAuto.replace('width="320" height="236"', `width="${AUTO.ancho}" height="${AUTO.alto}"`);
  const url = URL.createObjectURL(new Blob([fuente], { type: 'image/svg+xml' }));
  try {
    const imagen = new Image();
    await new Promise<void>((resolver, rechazar) => {
      imagen.onload = () => resolver();
      imagen.onerror = () => rechazar(new Error('No se pudo cargar el dibujo del auto'));
      imagen.src = url;
    });
    return imagen;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generarImagen(d: DatosImagen): Promise<Blob> {
  const [auto] = await Promise.all([cargarAuto(), esperarFuente()]);
  const canvas = document.createElement('canvas');
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar la imagen');
  dibujarImagen(ctx, auto, d);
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
