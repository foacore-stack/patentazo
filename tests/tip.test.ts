import { describe, expect, it } from 'vitest';
import { textoLectura, tocaTip, type CondicionesTip } from '../src/ui/tip';

const BASE: CondicionesTip = {
  gano: true,
  alPieDeLaLetra: false,
  hayComodin: true,
  logroAlPie: false,
  ultimoTip: null,
  hoy: '2026-12-16',
};

describe('tocaTip', () => {
  it('aparece si la frase vale pero no va al pie de la letra', () => {
    expect(tocaTip(BASE)).toBe(true);
  });

  it('aparece de nuevo otro día', () => {
    expect(tocaTip({ ...BASE, ultimoTip: '2026-12-15' })).toBe(true);
  });

  it.each<[string, Partial<CondicionesTip>]>([
    ['la frase aún no gana', { gano: false }],
    ['la frase ya va al pie de la letra', { alPieDeLaLetra: true }],
    ['ya apareció hoy', { ultimoTip: '2026-12-16' }],
    ['ya lo logró alguna vez', { logroAlPie: true }],
    ['la patente no tiene comodín', { hayComodin: false }],
  ])('no aparece si %s', (_caso, cambio) => {
    expect(tocaTip({ ...BASE, ...cambio })).toBe(false);
  });
});

describe('textoLectura', () => {
  it('une las letras y marca los comodines', () => {
    expect(textoLectura(['P', 'F', 'G', 'G'], ['O'])).toBe('P F G G O★');
    expect(textoLectura(['N', 'G'], ['Y', 'Z'])).toBe('N G Y★ Z★');
  });
});
