/** Copiar y compartir texto con las APIs del navegador; nada pasa por un servidor propio. */

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Sin permiso o sin contexto seguro: se intenta el método antiguo.
  }
  try {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.append(campo);
    campo.select();
    const ok = document.execCommand('copy');
    campo.remove();
    return ok;
  } catch {
    return false;
  }
}

export const puedeCompartir = () => typeof navigator.share === 'function';

export type ResultadoCompartir = 'compartido' | 'cancelado' | 'error';

export async function compartirTexto(texto: string): Promise<ResultadoCompartir> {
  try {
    await navigator.share({ text: texto });
    return 'compartido';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelado' : 'error';
  }
}
