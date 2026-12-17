import { describe, expect, it } from 'vitest';
import { hayTeclado } from '../src/ui/teclado';

describe('hayTeclado', () => {
  it.each([
    ['360×640 con teclado del 45 %', 352, 640],
    ['390×844 con teclado del 45 %', 464, 844],
    ['teléfono grande con teclado y barra de sugerencias', 540, 932],
  ])('detecta %s', (_caso, alto, altoBase) => {
    expect(hayTeclado({ enfocado: true, alto, altoBase })).toBe(true);
  });

  it('sin el campo enfocado no hay teclado', () => {
    expect(hayTeclado({ enfocado: false, alto: 352, altoBase: 640 })).toBe(false);
  });

  it('la barra del navegador que aparece o desaparece no cuenta', () => {
    expect(hayTeclado({ enfocado: true, alto: 584, altoBase: 640 })).toBe(false);
  });

  it('en el computador, con el campo enfocado y la ventana completa, no cambia nada', () => {
    expect(hayTeclado({ enfocado: true, alto: 900, altoBase: 900 })).toBe(false);
  });

  it('en una tablet queda espacio de sobra: se mantiene la escena completa', () => {
    expect(hayTeclado({ enfocado: true, alto: 780, altoBase: 1180 })).toBe(false);
  });
});
