/**
 * Detecta el teclado en pantalla y deja en <html> lo que necesita la hoja de estilos:
 * data-teclado, --vv-alto y --vv-arriba (el área que de verdad se ve).
 *
 * El navegador no avisa que el teclado se abrió. Según el teléfono, encoge solo el área visible
 * (visualViewport, lo normal en iPhone y en Chrome para Android) o la ventana completa; en ambos
 * casos visualViewport.height baja mientras el campo está enfocado.
 */

/** Menos que esto es la barra de direcciones apareciendo o escondiéndose. */
const BAJA_MINIMA = 120;
/** Con más alto visible que esto, la escena completa cabe igual (tablets, computador). */
const ALTO_HOLGADO = 600;

export interface MedidasPantalla {
  enfocado: boolean;
  /** Alto visible ahora, en px. */
  alto: number;
  /** Mayor alto visible visto con este mismo ancho, en px. */
  altoBase: number;
}

export function hayTeclado({ enfocado, alto, altoBase }: MedidasPantalla): boolean {
  return enfocado && alto <= ALTO_HOLGADO && altoBase - alto >= BAJA_MINIMA;
}

/** Empieza a vigilar el campo. Devuelve la función que deja todo como estaba. */
export function vigilarTeclado(campo: HTMLElement): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  const html = document.documentElement;
  const control = new AbortController();
  let ancho = window.innerWidth;
  let altoBase = 0;
  let abierto = false;
  let scrollAntes = 0;

  const revisar = () => {
    // Con zoom de pellizco el alto baja sin que haya teclado: se compara a escala 1.
    const alto = vv.height * vv.scale;
    if (window.innerWidth !== ancho) {
      ancho = window.innerWidth;
      altoBase = 0;
    }
    altoBase = Math.max(altoBase, alto);

    const ahora = hayTeclado({ enfocado: document.activeElement === campo, alto, altoBase });
    if (ahora) {
      html.style.setProperty('--vv-alto', `${vv.height}px`);
      html.style.setProperty('--vv-arriba', `${vv.offsetTop}px`);
    }
    if (ahora === abierto) return;
    abierto = ahora;
    if (ahora) scrollAntes = window.scrollY;
    html.toggleAttribute('data-teclado', ahora);
    if (!ahora) window.scrollTo(0, scrollAntes);
  };

  const opciones = { signal: control.signal };
  vv.addEventListener('resize', revisar, opciones);
  vv.addEventListener('scroll', revisar, opciones);
  campo.addEventListener('focus', revisar, opciones);
  campo.addEventListener('blur', revisar, opciones);
  revisar();

  return () => {
    control.abort();
    html.removeAttribute('data-teclado');
  };
}
