import { describe, expect, it } from 'vitest';
import { validarFrase } from '../src/core/validador';
import type { Modo } from '../src/core/tipos';
import { construirVista, frasePausada, LIMITE_CARACTERES, piezasPlaca } from '../src/ui/vista';

const LETRAS = ['K', 'D', 'C', 'X'];
const COMODINES = ['E'];
const EQUIV = { X: ['ch'] };

function vista(texto: string, modo: Modo = 'flexible', comodines = COMODINES) {
  const r = validarFrase(texto, { letras: LETRAS, comodines, modo, equivalencias: EQUIV });
  return construirVista(texto, r, { letras: LETRAS, comodines, modo });
}

describe('construirVista', () => {
  it('frase vacía: casillas vacías, la primera marcada como siguiente', () => {
    const v = vista('');
    expect(v.casillas.map((c) => c.estado)).toEqual(['siguiente', 'vacia', 'vacia', 'vacia']);
    expect(v.casillas.map((c) => c.palabra)).toEqual([null, null, null, null]);
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/K/);
    expect(v.caracteres).toBe(0);
    expect(v.limite).toBe(LIMITE_CARACTERES);
  });

  it('frase completa con comodín', () => {
    const v = vista('Kilometraje defectuoso, el carabinero xequee');
    expect(v.casillas.map((c) => [c.letra, c.palabra, c.estado])).toEqual([
      ['K', 'Kilometraje', 'cumple'],
      ['D', 'defectuoso', 'cumple'],
      ['C', 'carabinero', 'cumple'],
      ['X', 'xequee', 'cumple'],
    ]);
    expect(v.comodines).toEqual([{ letra: 'E', palabra: 'el', usada: true }]);
    expect(v.tono).toBe('ok');
    expect(v.gano).toBe(true);
    expect(v.mensaje).toBe('¡Patente completa!');
    expect(v.sobrantes).toEqual([]);
  });

  it('a medio escribir: dice qué letra sigue', () => {
    const v = vista('kilo dedo');
    expect(v.casillas.map((c) => c.estado)).toEqual(['cumple', 'cumple', 'siguiente', 'vacia']);
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/C/);
    expect(v.comodines[0]!.usada).toBe(false);
  });

  it('palabra que no cumple: la nombra y avisa que igual se puede compartir', () => {
    const v = vista('kilo perro casa');
    expect(v.tono).toBe('aviso');
    expect(v.mensaje).toContain('perro');
    expect(v.mensaje).toMatch(/D/);
    expect(v.mensaje).toMatch(/compartir/i);
    expect(v.sobrantes).toEqual(['perro', 'casa']);
  });

  it('palabra de más cuando ya están todas las letras', () => {
    const v = vista('kilo dedo casa xilo el eso', 'flexible');
    expect(v.tono).toBe('aviso');
    expect(v.mensaje).toContain('eso');
    expect(v.mensaje).toMatch(/sobra/i);
  });

  it('modo libre: no juzga', () => {
    const v = vista('hola chao', 'libre');
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/sin validación/i);
    expect(v.casillas.map((c) => c.palabra)).toEqual(['hola', 'chao', null, null]);
    expect(v.casillas.map((c) => c.estado)).toEqual(['libre', 'libre', 'vacia', 'vacia']);
  });

  it('sin comodines no hay fichas', () => {
    expect(vista('kilo', 'flexible', []).comodines).toEqual([]);
  });

  it('dos comodines iguales se muestran por separado', () => {
    const r = validarFrase('el kilo eso', { letras: LETRAS, comodines: ['E', 'E'], modo: 'flexible', equivalencias: EQUIV });
    const v = construirVista('el kilo eso', r, { letras: LETRAS, comodines: ['E', 'E'], modo: 'flexible' });
    expect(v.comodines).toEqual([
      { letra: 'E', palabra: 'el', usada: true },
      { letra: 'E', palabra: 'eso', usada: true },
    ]);
  });

  it('cuenta caracteres', () => {
    expect(vista('hola').caracteres).toBe(4);
  });

  it('sin frase completa no gana, tampoco en modo libre', () => {
    expect(vista('kilo dedo').gano).toBe(false);
    expect(vista('hola', 'libre').gano).toBe(false);
  });
});

describe('construirVista sin validación', () => {
  it('no da por usado ningún comodín: su ficha se puede seguir tocando', () => {
    const r = validarFrase('uno dos tres cuatro cinco', { letras: LETRAS, comodines: COMODINES, modo: 'libre', equivalencias: EQUIV });
    const v = construirVista('uno dos tres cuatro cinco', r, { letras: LETRAS, comodines: COMODINES, modo: 'libre' });
    expect(v.comodines.some((c) => c.usada)).toBe(false);
  });
});

describe('construirVista mientras se escribe la última palabra', () => {
  function escribiendo(texto: string) {
    const r = validarFrase(texto, { letras: LETRAS, comodines: COMODINES, modo: 'flexible', equivalencias: EQUIV });
    return construirVista(texto, r, { letras: LETRAS, comodines: COMODINES, modo: 'flexible', escribiendo: true });
  }

  it('la letra queda a medias hasta terminar la palabra', () => {
    expect(escribiendo('kilo de').casillas.map((c) => c.estado)).toEqual(['cumple', 'escribiendo', 'siguiente', 'vacia']);
  });

  it('no reclama por una palabra que aún no termina («c» puede ser «ch» para la X)', () => {
    const v = escribiendo('kilo dedo casa c');
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/X/);
    expect(v.casillas[3]!.estado).toBe('siguiente');
  });

  it('una palabra de más a medio escribir tampoco reclama', () => {
    const v = escribiendo('kilo dedo casa chao p');
    expect(v.tono).toBe('neutro');
    expect(v.gano).toBe(false);
  });

  it('con la letra comodín recién puesta, invita a completar la palabra', () => {
    const r = validarFrase('kilo z', { letras: LETRAS, comodines: ['Z'], modo: 'flexible', equivalencias: EQUIV });
    const v = construirVista('kilo z', r, { letras: LETRAS, comodines: ['Z'], modo: 'flexible', escribiendo: true });
    expect(v.mensaje).toBe('Completa tu palabra con Z.');
    expect(v.tono).toBe('neutro');
  });

  it('sí reclama si la que falla es una palabra anterior', () => {
    expect(escribiendo('kilo perro cas').tono).toBe('aviso');
  });

  it('no canta victoria con la primera letra de la última palabra', () => {
    expect(escribiendo('kilo dedo casa x')).toMatchObject({ gano: false, tono: 'neutro' });
    expect(escribiendo('kilo dedo casa xi')).toMatchObject({ gano: true, tono: 'ok' });
    expect(escribiendo('kilo dedo casa xi').casillas[3]!.estado).toBe('cumple');
  });

  it('al empezar el comodín no se pierde la victoria', () => {
    expect(escribiendo('kilo dedo casa chao e').gano).toBe(true);
  });
});

describe('frasePausada', () => {
  it.each([
    ['', true],
    ['hola ', true],
    ['hola,', true],
    ['hola', false],
    ['más', false],
    ["pa'", false],
  ])('«%s» → %s', (texto, pausada) => {
    expect(frasePausada(texto)).toBe(pausada);
  });
});

describe('piezasPlaca', () => {
  it('formato actual: cuatro letras y un comodín', () => {
    expect(piezasPlaca('LL·LL·NN', '25')).toEqual([
      { tipo: 'letra', indice: 0 },
      { tipo: 'letra', indice: 1 },
      { tipo: 'separador' },
      { tipo: 'letra', indice: 2 },
      { tipo: 'letra', indice: 3 },
      { tipo: 'separador' },
      { tipo: 'digitos', digitos: '25', indice: 0 },
    ]);
  });

  it('formato clásico: dos comodines en orden', () => {
    expect(piezasPlaca('LL·NN·NN', '8054').filter((x) => x.tipo === 'digitos')).toEqual([
      { tipo: 'digitos', digitos: '80', indice: 0 },
      { tipo: 'digitos', digitos: '54', indice: 1 },
    ]);
  });

  it('un par 00 de una patente antigua no da comodín ni corre el orden', () => {
    expect(piezasPlaca('LL·NN·NN', '0054').filter((x) => x.tipo === 'digitos')).toEqual([
      { tipo: 'digitos', digitos: '00', indice: null },
      { tipo: 'digitos', digitos: '54', indice: 0 },
    ]);
  });

  it('un dígito suelto forma su propio comodín', () => {
    expect(piezasPlaca('LLLLL·N', '7').at(-1)).toEqual({ tipo: 'digitos', digitos: '7', indice: 0 });
  });
});
